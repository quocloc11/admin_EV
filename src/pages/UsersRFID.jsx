import { BusyButton, LoadingStatus } from '../components/Loading';
import { useState } from 'react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';

export default function UsersRFID({ token, onUnauthorized }) {
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(null);
  const [email, setEmail] = useState('');
  const [usbUid, setUsbUid] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const result = useMonitor('/admin/rfid', token, onUnauthorized, revision, null);

  const uid = usbUid.trim();

  async function link(event) {
    event.preventDefault();
    if (pending || !uid) return;
    setPending('link');
    setNotice('');
    setError('');
    try {
      const { message } = await api('/admin/rfid', {
        token, method: 'POST', body: { email: email.trim(), reader: 'usb', rfidUid: uid },
      });
      setUsbUid('');
      setEmail('');
      setNotice(message);
      setRevision(value => value + 1);
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setError(error.message);
    } finally {
      setPending(null);
    }
  }

  async function toggle(card) {
    if (pending) return;
    setPending(card.id);
    setNotice('');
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
    <form onSubmit={link} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">Cấp thẻ tại quầy</h2>
      <p className="text-sm text-slate-600">Khách cung cấp email tài khoản. Nhân viên quét thẻ tại quầy, xác nhận liên kết rồi giao thẻ cho khách.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Quét thẻ RFID
          <input className="mt-1 w-full rounded-lg border border-slate-300 p-2" value={usbUid}
            onChange={event => setUsbUid(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }}
            placeholder="Đặt con trỏ tại đây rồi chạm thẻ" pattern="(?:[0-9A-Fa-f]{2}){2,10}"
            maxLength={20} autoComplete="off" readOnly={Boolean(pending)} required />
          <span className="mt-1 block text-xs text-slate-600">Dùng đầu đọc USB đã cấu hình tại quầy.</span>
        </label>
        <label className="text-sm font-medium">Email tài khoản trên app
          <input className="mt-1 w-full rounded-lg border border-slate-300 p-2" type="email" autoComplete="off"
            value={email} onChange={event => setEmail(event.target.value)} readOnly={Boolean(pending)} maxLength={254} required />
        </label>
      </div>
      <BusyButton type="submit" busy={pending === 'link'} busyLabel="Đang liên kết…"
        disabled={Boolean(pending) || !uid || !email.trim()} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">
        Xác nhận cấp thẻ
      </BusyButton>
    </form>
    {notice && <p role="status" className="text-sm text-teal-800">{notice}</p>}
    {(error || result.error) && <p role="alert">{error || result.error}</p>}
    {!result.data && !result.error && <LoadingStatus>Đang tải thẻ RFID…</LoadingStatus>}
    {result.data?.length === 0 && <p>Chưa có thẻ RFID trong danh mục.</p>}
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">{result.data?.map(card => <li key={card.id} className="flex flex-wrap items-center gap-4 p-4">
      <div className="min-w-0"><p className="break-all font-mono font-semibold">{card.uid || card.id}</p>
        <p className="break-all text-xs text-slate-600">{card.ownerEmail || card.userId || 'Chưa có chủ thẻ'}</p></div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${card.locked ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>
        {card.locked ? 'Đã khóa' : 'Hoạt động'}
      </span>
      <BusyButton disabled={Boolean(pending)} busy={pending === card.id} busyLabel="Đang cập nhật…" className="ml-auto rounded border px-3 py-1" onClick={() => toggle(card)}>
        {card.locked ? 'Mở khóa' : 'Khóa thẻ'}
      </BusyButton>
    </li>)}</ul>
  </section>;
}
