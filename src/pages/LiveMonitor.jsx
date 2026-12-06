import { useState } from 'react';
import { api } from '../services/api';
import { AlertList } from './AlertList';
import { Link, useParams } from 'react-router-dom';
import { describeUpdate, useMonitor } from '../services/useMonitor';

export default function LiveMonitor({ token, onUnauthorized }) {
  const { id } = useParams();
  const stationId = encodeURIComponent(id);
  const [code, setCode] = useState('');
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const alerts = useMonitor(`/admin/alerts?stationId=${stationId}`, token, onUnauthorized, revision);
  const stations = useMonitor('/admin/stations', token, onUnauthorized, revision);
  const chargers = useMonitor(`/chargers?stationId=${stationId}`, token, onUnauthorized, revision);
  const sessions = useMonitor(`/admin/stations/${stationId}/sessions`, token, onUnauthorized, revision);
  const station = stations.data?.find(item => item.id === id);
  const error = stations.error || chargers.error || sessions.error;
  const orphanSessions = sessions.data?.filter(session => !chargers.data?.some(charger => charger.id === session.chargerId));

  async function mutate(path, method, body) {
    setPending(true);
    setMessage('');
    setActionError('');
    try {
      await api(path, { method, body, token });
      setRevision(value => value + 1);
      if (body?.code) setCode('');
      setMessage(body?.code ? 'Đã thêm trụ vào trạm.' : method === 'POST' ? 'Đã gửi yêu cầu dừng. Chờ thiết bị xác nhận relay đã ngắt.' : 'Đã cập nhật chế độ bảo trì.');
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setActionError(error.message);
    } finally {
      setPending(false);
    }
  }

  function stop(sessionId) {
    if (window.confirm('Gửi yêu cầu dừng sạc khẩn cấp cho phiên này?')) {
      mutate('/admin/sessions/' + encodeURIComponent(sessionId) + '/remote-stop', 'POST');
    }
  }

  function renderSessions(items) {
    if (!sessions.data) return <p>Đang tải phiên sạc…</p>;
    if (!items.length) return <p>Chưa có phiên sạc.</p>;
    return <ul className="divide-y divide-slate-100">
      {items.map(session => (
        <li key={session.id} className="py-2">
          <span className="font-medium">{session.id}</span> · {session.status}
          <p className="text-sm text-slate-600">{describeUpdate(session.updatedAt)} · {session.source === 'device' ? 'Thiết bị' : 'Nguồn chưa xác định'}{session.reason ? ' · ' + session.reason : ''}</p>
          {session.energyKwh != null && <p>{session.energyKwh.toLocaleString('vi-VN', { maximumFractionDigits: 6 })} kWh
            {session.elapsedSec != null && ` · ${Math.floor(session.elapsedSec / 60)} phút ${session.elapsedSec % 60} giây`}
            {session.powerW != null && ` · ${session.powerW.toLocaleString('vi-VN')} W`}
          </p>}
          {session.receipt && <p>
            Tổng phí {session.receipt.totalVnd.toLocaleString('vi-VN')} đ
            {' · '}Đã thu {session.receipt.collectedVnd.toLocaleString('vi-VN')} đ
            {' · '}{session.receipt.dueVnd > 0
              ? `Chờ thanh toán ${session.receipt.dueVnd.toLocaleString('vi-VN')} đ`
              : session.receipt.totalVnd === 0 ? 'Không phát sinh phí' : 'Đã thanh toán'}
          </p>}
          {session.stopRequestedAt && ['active', 'charging'].includes(session.status) && <p>Đang chờ thiết bị xác nhận dừng.</p>}
          {session.source === 'device' && !session.stopRequestedAt && ['active', 'charging'].includes(session.status) && (
            <button disabled={pending} className="rounded border border-red-700 px-3 py-1 text-red-700" onClick={() => stop(session.id)}>Dừng sạc khẩn cấp từ xa</button>
          )}
        </li>
      ))}
    </ul>;
  }

  return (
    <section className="mx-auto max-w-5xl space-y-4 p-8">
      <Link to="/admin/stations" className="text-blue-700">← Danh sách trạm</Link>
      <h1 className="text-3xl font-bold">Trạm {station?.name || id}</h1>
      {station && <p>{station.status} · {describeUpdate(station.updatedAt)}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
          {actionError && <p role="alert" className="text-red-700">{actionError}</p>}
      {message && <p role="status">{message}</p>}
      <h2 className="text-xl font-semibold">Trụ sạc {chargers.data ? `(${chargers.data.length})` : ''}</h2>
      {station && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault();
        if (code.trim()) mutate('/admin/stations/' + stationId + '/chargers', 'POST', { code: code.trim() });
      }}>
        <label>Mã trụ mới<input className="ml-2 rounded border p-2" value={code} onChange={event => setCode(event.target.value)} maxLength={40} required /></label>
        <button type="submit" className="rounded bg-blue-700 px-3 py-2 text-white" disabled={pending || !code.trim()}>Thêm trụ</button>
      </form>}
      {!chargers.data && !chargers.error && <p>Đang tải trụ sạc…</p>}
      {chargers.data?.length === 0 && <p>Chưa có trụ đăng ký.</p>}
      {chargers.data?.map(charger => (
        <article key={charger.id} className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="font-bold">Trụ {charger.code || charger.id} · {charger.status}</h3>
          <p className="mb-3 text-sm text-slate-600">{describeUpdate(charger.updatedAt)}</p>
                    <p>{charger.offline ? 'Mất kết nối thiết bị' : charger.source === 'device' ? 'Dữ liệu thiết bị' : 'Chưa có dữ liệu đo từ thiết bị'}</p>
          <p>Relay {charger.relayClosed == null ? 'chưa rõ' : charger.relayClosed ? 'đóng' : 'ngắt'}</p>
      {charger.source === 'device' && !charger.offline && <p>{charger.voltage ?? '—'} V · {charger.current ?? '—'} A · {charger.temperature ?? '—'} °C{charger.powerW != null && ` · ${charger.powerW} W`}</p>}
          {charger.monitoringOnly && <p className="text-sm text-slate-600">Chỉ giám sát. RFID và relay do trụ điều khiển.</p>}
          {charger.deviceManaged && !charger.monitoringOnly && <button disabled={pending} className="my-2 rounded border px-2 py-1"
            onClick={() => mutate('/admin/chargers/' + encodeURIComponent(charger.id) + '/maintenance', 'PATCH', { maintenance: !(charger.maintenance ?? charger.status === 'maintenance') })}>
            {(charger.maintenance ?? charger.status === 'maintenance') ? 'Tắt bảo trì' : 'Bật bảo trì'}
          </button>}
          <h4 className="font-semibold">Phiên sạc</h4>
          {renderSessions(sessions.data?.filter(session => session.chargerId === charger.id) || [])}
        </article>
      ))}
      {chargers.data && orphanSessions?.length > 0 && (
        <article className="rounded-xl bg-white p-5">
          <h3 className="font-bold">Phiên chưa có trụ tương ứng</h3>
          {renderSessions(orphanSessions)}
        </article>
      )}
      <h2 className="text-xl font-semibold">Cảnh báo an toàn</h2>
      <AlertList alerts={alerts} />
    </section>
  );
}
