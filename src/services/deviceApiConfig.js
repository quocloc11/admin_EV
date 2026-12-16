const defaultDeviceApi = 'http://ev-charge.local:5000/api';

export function resolveDeviceApiUrl(configured) {
  const securePage = globalThis.location?.protocol === 'https:';
  const fallback = securePage ? null : defaultDeviceApi;
  const value = configured ?? import.meta.env.VITE_DEVICE_API_URL?.trim();
  if (!value) return fallback;
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && (!securePage || url.protocol === 'https:') &&
        !url.username && !url.password && !url.search && !url.hash &&
        /^[a-z0-9.-]+$/i.test(url.hostname) && !url.hostname.startsWith('127.') &&
        !['localhost', '0.0.0.0'].includes(url.hostname) &&
        url.pathname.replace(/\/+$/, '') === '/api') return url.origin + '/api';
  } catch {
    return null;
  }
  return null;
}
