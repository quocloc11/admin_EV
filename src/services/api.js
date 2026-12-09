import { API_URL } from './apiConfig';

export async function api(path, { token, body, method = 'GET', signal } = {}) {
  const timeout = AbortSignal.timeout(10000);
  let response;
  let payload;
  try {
    response = await fetch(API_URL + path, {
      method, signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    payload = await response.json().catch(error => {
      if (error instanceof SyntaxError) return {};
      throw error;
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(timeout.aborted
      ? 'Máy chủ phản hồi quá chậm. Vui lòng thử lại.'
      : 'Không kết nối được máy chủ. Hãy kiểm tra mạng và địa chỉ VITE_API_URL.', { cause: error });
  }
  if (!response.ok) {
    const error = new Error(payload.message || `Yêu cầu thất bại (${response.status})`);
    error.status = response.status;
    error.code = payload.code;
    throw error;
  }
  return payload;
}
