import { BusyButton, LoadingStatus } from '../components/Loading';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';

export default function UsersRFID({ token, onUnauthorized }) {
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(null);
  const [email, setEmail] = useState('');
  const [reader, setReader] = useState('usb');
  const [usbUid, setUsbUid] = useState('');
  const [chargerId, setChargerId] = useState('');
  const [capture, setCapture] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const result = useMonitor('/admin/rfid', token, onUnauthorized, revision, null);

  const inventory = useMonitor('/chargers', token, onUnauthorized, revision, 10000);
  const capturePath = capture ? '/admin/rfid/capture/' + encodeURIComponent(capture.id) : null;
  const captureResult = useMonitor(capturePath, token, onUnauthorized, 0, 2000);
  const uid = reader === 'usb' ? usbUid.trim() : captureResult.data?.uid;

  useEffect(() => {
    if (!capture) return;
    const timeout = setTimeout(() => setCapture(null), Math.max(0, Date.parse(capture.expiresAt) - Date.now()));
    return () => clearTimeout(timeout);
  }, [capture]);

  async function arm() {
    if (pending) return;
    setPending('arm');
    setError('');
    setNotice('');
    try {
      const { data } = await api('/admin/rfid/capture/' + encodeURIComponent(chargerId), { token, method: 'POST' });
      setCapture({ id: chargerId, expiresAt: data.expiresAt });
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setError(error.message);
    } finally {
      setPending(null);
    }
  }

  async function cancel() {
    if (pending || !capturePath) return;
    setPending('cancel');
    try {
      await api(capturePath, { token, method: 'DELETE' });
      setCapture(null);
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setError(error.message);
    } finally {
      setPending(null);
    }
  }

  async function link(event) {
    event.preventDefault();
    if (pending || !uid || (reader === 'charger' && !capture)) return;
    setPending('link');
    setNotice('');
    setError('');
    try {
      const { message } = await api('/admin/rfid', {
        token, method: 'POST', body: { email: email.trim(), ...(reader === 'usb' ? { reader, rfidUid: uid } : { captureChargerId: capture.id }) },
      });
      setCapture(null);
      setUsbUid('');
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
      <h2 className="font-semibold">Liên kết thẻ mới</h2>
      <label className="block text-sm font-medium">Đầu đọc
        <select className="mt-1 w-full rounded-lg border border-slate-300 p-2" value={reader}
          onChange={event => setReader(event.target.value)} disabled={Boolean(pending || capture)}>
          <option value="usb">USB tại quầy</option>
          <option value="charger">Đầu đọc trên trụ</option>
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {reader === 'usb' ? <label className="text-sm font-medium">Quét thẻ RFID
          <input className="mt-1 w-full rounded-lg border border-slate-300 p-2" value={usbUid}
            onChange={event => setUsbUid(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }}
            placeholder="Đặt con trỏ tại đây rồi chạm thẻ" pattern="(?:[0-9A-Fa-f]{2}){2,10}"
            maxLength={20} autoComplete="off" readOnly={Boolean(pending)} required />
          <span className="mt-1 block text-xs text-slate-600">Dùng đầu đọc USB xuất UID dạng HEX theo cùng thứ tự byte với trụ.</span>
        </label> :
        <label className="text-sm font-medium">Trụ đọc thẻ
          <select className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2"
            value={chargerId} onChange={event => setChargerId(event.target.value)} disabled={Boolean(pending || capture)} required>
            <option value="">Chọn trụ đang rảnh</option>
            {inventory.data?.filter(charger => charger.deviceManaged && !charger.monitoringOnly &&
              !charger.offline && charger.relayClosed === false && !['charging', 'reserved', 'faulted'].includes(charger.status))
              .map(charger => <option key={charger.id} value={charger.id}>{charger.code || charger.id}</option>)}
          </select>
        </label>}
        <label className="text-sm font-medium">Email tài khoản trên app
          <input className="mt-1 w-full rounded-lg border border-slate-300 p-2" type="email" autoComplete="off"
            value={email} onChange={event => setEmail(event.target.value)} readOnly={Boolean(pending)} maxLength={254} required />
        </label>
      </div>
      {reader === 'usb' && <BusyButton type="submit" busy={pending === 'link'} busyLabel="Đang liên kết…"
        disabled={Boolean(pending) || !uid || !email.trim()} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">
        Xác nhận liên kết
      </BusyButton>}
      {reader === 'charger' && !capture && <BusyButton busy={pending === 'arm'} busyLabel="Đang bật đầu đọc…" disabled={Boolean(pending) || !chargerId}
        onClick={arm} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Bắt đầu đọc thẻ</BusyButton>}
      {capture && <>
        <p role="status" className="text-sm text-teal-900">{uid ? 'Đã đọc thẻ. Kiểm tra email khách hàng rồi xác nhận.' : 'Chạm thẻ vào đầu đọc của trụ đã chọn. Cửa sổ đọc dài 60 giây.'}</p>
        <div className="flex flex-wrap gap-2">
          <BusyButton type="submit" busy={pending === 'link'} busyLabel="Đang liên kết…" disabled={Boolean(pending) || !uid || !email.trim()}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Xác nhận liên kết</BusyButton>
          <BusyButton busy={pending === 'cancel'} busyLabel="Đang hủy…" disabled={Boolean(pending)}
            onClick={cancel} className="rounded-lg border px-4 py-2 text-sm">Hủy đọc thẻ</BusyButton>
        </div>
      </>}
    </form>
    {notice && <p role="status" className="text-sm text-teal-800">{notice}</p>}
    {(error || captureResult.error || inventory.error || result.error) && <p role="alert">{error || captureResult.error || inventory.error || result.error}</p>}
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
