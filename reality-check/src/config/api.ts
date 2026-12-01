const rawApiUrl =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? "";

const normalizedApiUrl =
  rawApiUrl && !/^https?:\/\//i.test(rawApiUrl)
    ? `https://${rawApiUrl}`
    : rawApiUrl;

/**
 * Backend origin without trailing slash.
 * Defaults to "" so Vite's /api dev proxy (or a same-origin reverse proxy)
 * handles relative /api/... requests seamlessly.
 */
export const API_BASE_URL = normalizedApiUrl.replace(/\/$/, "");
