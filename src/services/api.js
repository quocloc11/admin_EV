import { API_URL } from './apiConfig';

export async function api(path, { token, body, method = 'GET', signal } = {}) {
  if (window.location.protocol === 'file:') {
    throw new Error('Mở Admin tại http://localhost:4173/admin/ sau khi chạy npm.cmd run preview:platform.');
  }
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
      if (error instanceof SyntaxError) return null;
      throw error;
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(timeout.aborted
      ? 'Máy chủ phản hồi quá chậm. Vui lòng thử lại.'
      : 'Không kết nối được API. Kiểm tra kết nối và cửa sổ đang chạy backend.', { cause: error });
  }
  if (response.ok && !payload) {
    throw new Error('Trang web chưa chuyển tiếp được /api. Hãy mở bằng máy chủ preview của dự án.');
  }
  if (!response.ok) {
    const fallback = [502, 503, 504].includes(response.status)
      ? 'Backend chưa phản hồi. Kiểm tra máy chủ và cổng API.'
      : `Yêu cầu thất bại (${response.status})`;
    const error = new Error(payload?.message || fallback);
    error.status = response.status;
    error.code = payload?.code;
    throw error;
  }
  return payload;
}
