import { API_VERSION_PATH } from '../constants/configuration';

const rawApiOrigin = process.env.EXPO_PUBLIC_API_ORIGIN?.trim();

export const apiConfig = {
  apiOrigin: rawApiOrigin ? rawApiOrigin.replace(/\/+$/, '') : null,
  apiVersionPath: API_VERSION_PATH,
};

export function getApiConfigurationError(): string | null {
  if (!apiConfig.apiOrigin) {
    return 'The API address is not configured. Set EXPO_PUBLIC_API_ORIGIN before starting the app.';
  }

  try {
    const parsed = new URL(apiConfig.apiOrigin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'EXPO_PUBLIC_API_ORIGIN must use http or https.';
    }
  } catch {
    return 'EXPO_PUBLIC_API_ORIGIN is not a valid URL.';
  }

  return null;
}
