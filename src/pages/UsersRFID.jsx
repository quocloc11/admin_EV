import { useState } from 'react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';

export default function UsersRFID({ token, onUnauthorized }) {
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const result = useMonitor('/admin/rfid', token, onUnauthorized, revision);

  async function toggle(card) {
    setPending(true);
    setError('');
    try {
      await api('/admin/rfid/' + encodeURIComponent(card.id), { token, method: 'PATCH', body: { locked: !card.locked } });
      setRevision(value => value + 1);
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return <section className="space-y-4 p-8">
    <h1 className="text-2xl font-bold">Thẻ RFID</h1>
    {(error || result.error) && <p role="alert">{error || result.error}</p>}
    {!result.data && !result.error && <p>Đang tải…</p>}
    {result.data?.length === 0 && <p>Chưa có thẻ RFID trong danh mục.</p>}
    <ul className="divide-y bg-white">{result.data?.map(card => <li key={card.id} className="flex items-center gap-4 p-4">
      <span>{card.uid || card.id} · {card.userId || 'Chưa có chủ thẻ'} · {card.locked ? 'Đã khóa' : 'Hoạt động'}</span>
      <button disabled={pending} className="ml-auto rounded border px-3 py-1" onClick={() => toggle(card)}>
        {card.locked ? 'Mở khóa' : 'Khóa thẻ'}
      </button>
    </li>)}</ul>
  </section>;
}
