import { useEffect, useState } from 'react';
import { api } from './api';

export function useMonitor(path, token, onUnauthorized, revision = 0, interval = 10000) {
  const [result, setResult] = useState({ path: null, data: null, error: '' });

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let timer;
    let quotaRetryAt = 0;
    let running = false;
    async function refresh() {
      if (running || (interval !== null && document.hidden)) return;
      running = true;
      let delay = interval;
      try {
        const { data } = await api(path, { token, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, data, error: '' });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.code === 'FIRESTORE_RESOURCE_EXHAUSTED') {
          quotaRetryAt = Date.now() + 60000;
          delay = Math.max(interval ?? 0, 60000);
        }
        if ([401, 403].includes(error.status)) onUnauthorized();
        setResult(previous => ({
          path, data: previous.path === path ? previous.data : null, error: error.message,
        }));
      } finally {
        running = false;
        if (!controller.signal.aborted && interval !== null && !document.hidden) timer = setTimeout(refresh, delay);
      }
    }
    function onVisibility() {
      if (interval === null) return;
      if (document.hidden) clearTimeout(timer);
      else if (quotaRetryAt > Date.now()) timer = setTimeout(refresh, quotaRetryAt - Date.now());
      else refresh();
    }
    document.addEventListener('visibilitychange', onVisibility);
    refresh();
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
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
