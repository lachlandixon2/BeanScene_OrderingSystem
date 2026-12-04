import { ApiFieldError } from '../../types/api';

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'malformed-response'
  | 'unauthorized'
  | 'forbidden'
  | 'validation'
  | 'not-found'
  | 'conflict'
  | 'server'
  | 'http';

export class ApiError extends Error {
  readonly status: number | null;
  readonly kind: ApiErrorKind;
  readonly fields: ApiFieldError[];

  constructor(
    message: string,
    options: {
      status?: number | null;
      kind?: ApiErrorKind;
      fields?: ApiFieldError[];
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? null;
    this.kind = options.kind ?? 'http';
    this.fields = options.fields ?? [];
  }
}
