import { BusyButton, LoadingStatus } from '../components/Loading';
import { useState } from 'react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';

export default function UsersRFID({ token, onUnauthorized }) {
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const result = useMonitor('/admin/rfid', token, onUnauthorized, revision);

  async function toggle(card) {
    if (pending) return;
    setPending(card.id);
    setError('');
    try {
      await api('/admin/rfid/' + encodeURIComponent(card.id), { token, method: 'PATCH', body: { locked: !card.locked } });
      setRevision(value => value + 1);
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setError(error.message);
    } finally {
      setPending(null);
    }
  }

  return <section className="mx-auto max-w-5xl space-y-4 p-4 sm:p-8">
    <h1 className="text-2xl font-bold">Thẻ RFID</h1>
    {(error || result.error) && <p role="alert">{error || result.error}</p>}
    {!result.data && !result.error && <LoadingStatus>Đang tải thẻ RFID…</LoadingStatus>}
    {result.data?.length === 0 && <p>Chưa có thẻ RFID trong danh mục.</p>}
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">{result.data?.map(card => <li key={card.id} className="flex flex-wrap items-center gap-4 p-4">
      <div className="min-w-0"><p className="break-all font-mono font-semibold">{card.uid || card.id}</p>
        <p className="break-all text-xs text-slate-600">{card.userId || 'Chưa có chủ thẻ'}</p></div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${card.locked ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>
        {card.locked ? 'Đã khóa' : 'Hoạt động'}
      </span>
      <BusyButton disabled={Boolean(pending)} busy={pending === card.id} busyLabel="Đang cập nhật…" className="ml-auto rounded border px-3 py-1" onClick={() => toggle(card)}>
        {card.locked ? 'Mở khóa' : 'Khóa thẻ'}
      </BusyButton>
    </li>)}</ul>
  </section>;
}
