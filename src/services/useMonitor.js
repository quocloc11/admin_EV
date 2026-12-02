import { useEffect, useState } from 'react';
import { api } from './api';

export function useMonitor(path, token, onUnauthorized, revision = 0, interval = 10000) {
  const [result, setResult] = useState({ path: null, data: null, error: '' });

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let timer;
    async function refresh() {
      try {
        const { data } = await api(path, { token, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, data, error: '' });
      } catch (error) {
        if (controller.signal.aborted) return;
        if ([401, 403].includes(error.status)) onUnauthorized();
        setResult(previous => ({
          path, data: previous.path === path ? previous.data : null, error: error.message,
        }));
      } finally {
        if (!controller.signal.aborted && interval !== null) timer = setTimeout(refresh, interval);
      }
    }
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, token, onUnauthorized, revision, interval]);

  return result.path === path ? result : { data: null, error: '' };
}

export function describeUpdate(value, now = Date.now()) {
  if (!value) return 'Chưa có thời điểm cập nhật';
  const date = new Date(value);
  return `${date.toLocaleString('vi-VN')}${now - date.getTime() > 60000 ? ' · Dữ liệu cũ (> 1 phút)' : ''}`;
}
