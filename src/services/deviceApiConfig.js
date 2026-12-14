const defaultDeviceApi = 'http://ev-charge.local:5000/api';

function deviceApiUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' && !url.username && !url.password && !url.search && !url.hash &&
        /^[a-z0-9.-]+$/i.test(url.hostname) && !url.hostname.startsWith('127.') &&
        !['localhost', '0.0.0.0'].includes(url.hostname) &&
        url.pathname.replace(/\/+$/, '') === '/api') return url.origin + '/api';
  } catch {
    return defaultDeviceApi;
  }
  return defaultDeviceApi;
}

export const DEVICE_API_URL = deviceApiUrl(import.meta.env.VITE_DEVICE_API_URL?.trim());
