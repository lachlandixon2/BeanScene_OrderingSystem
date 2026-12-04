import { apiConfig, getApiConfigurationError } from '../../config/env';
import { ErrorEnvelope, SuccessEnvelope } from '../../types/api';
import { ApiError, ApiErrorKind } from './errors';
import { getConnectivityState } from '../../connectivity/connectivityStore';

// Every API request has a 15-second timeout. Callers may override it explicitly
// for unusually large uploads or reports; retries should remain user initiated.
export const API_REQUEST_TIMEOUT_MS = 15000;

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: object;
  headers?: Record<string, string>;
  timeoutMs?: number;
  protected?: boolean;
}

export interface ApiResponse<T> {
  status: number;
  data: T | null;
  headers: Headers;
  message: string | null;
  etag: string | null;
}

let accessToken: string | null = null;
let unauthorizedHandler: (() => void | Promise<void>) | null = null;

export function setApiAccessToken(token: string | null): void {
  accessToken = token;
}

export function setApiUnauthorizedHandler(handler: (() => void | Promise<void>) | null): void {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, query?: object): string {
  if (!apiConfig.apiOrigin) {
    throw new ApiError(getApiConfigurationError() ?? 'The API address is not configured.', {
      kind: 'http',
    });
  }

  const normalisedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${apiConfig.apiOrigin}${apiConfig.apiVersionPath}${normalisedPath}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

function kindForStatus(status: number): ApiErrorKind {
  if (status === 400) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'server';
  return 'http';
}

function publicStatusMessage(status: number, message?: string): string {
  if (status === 400) return 'Please check the entered information and try again.';
  if (status === 401) return 'Your session is no longer valid. Please log in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested item could not be found.';
  if (status === 409) return message || 'This action conflicts with the current state.';
  if (status >= 500) return 'The service is currently unavailable. Please try again.';
  return message || 'The request could not be completed.';
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<ApiResponse<T>> {
  const configurationError = getApiConfigurationError();
  if (configurationError) {
    throw new ApiError(configurationError, { kind: 'http' });
  }

  const method = options.method ?? 'GET';
  if (method !== 'GET' && getConnectivityState() === 'disconnected') {
    throw new ApiError('Server operations are unavailable while offline. Changes are not queued.', {
      kind: 'network',
    });
  }
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.protected && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? API_REQUEST_TIMEOUT_MS);

  let response: globalThis.Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.', {
        kind: 'timeout',
      });
    }
    throw new ApiError('Unable to connect to the Bean Scene service. Check your connection.', {
      kind: 'network',
    });
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 304) {
    return {
      status: 304,
      data: null,
      headers: response.headers,
      message: null,
      etag: response.headers.get('ETag') ?? null,
    };
  }

  const text = await response.text();
  let payload: unknown = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new ApiError('The service returned an unexpected response. Please try again.', {
        status: response.status,
        kind: 'malformed-response',
      });
    }
  }

  if (!response.ok) {
    const errorPayload = payload as Partial<ErrorEnvelope> | null;
    const fields = Array.isArray(errorPayload?.errors)
      ? errorPayload.errors.map((error) => ({
          field: typeof error.field === 'string' ? error.field : undefined,
          message: typeof error.message === 'string' ? error.message : 'Invalid value',
        }))
      : [];

    if (response.status === 401 && unauthorizedHandler) {
      await unauthorizedHandler();
    }

    throw new ApiError(publicStatusMessage(response.status, errorPayload?.message), {
      status: response.status,
      kind: kindForStatus(response.status),
      fields,
    });
  }

  if (text && (!payload || typeof payload !== 'object')) {
    throw new ApiError('The service returned an unexpected response. Please try again.', {
      status: response.status,
      kind: 'malformed-response',
    });
  }

  if (text) {
    const successPayload = payload as Partial<SuccessEnvelope<T>>;
    if (successPayload.success !== true || !('data' in successPayload)) {
      throw new ApiError('The service returned an unexpected response. Please try again.', {
        status: response.status,
        kind: 'malformed-response',
      });
    }

    return {
      status: response.status,
      data: successPayload.data as T,
      headers: response.headers,
      message: successPayload.message ?? null,
      etag: response.headers.get('ETag') ?? null,
    };
  }

  return {
    status: response.status,
    data: null,
    headers: response.headers,
    message: null,
    etag: response.headers.get('ETag') ?? null,
  };
}
