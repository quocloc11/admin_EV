const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export async function api(path, { token, body, method = 'GET', signal } = {}) {
  const response = await fetch(baseUrl + path, {
    method, signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || `Yêu cầu thất bại (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}
