import { useState } from 'react';
import { api } from '../services/api';
import { AlertList } from './AlertList';
import { Link, useParams } from 'react-router-dom';
import { describeUpdate, useMonitor } from '../services/useMonitor';

const chargerLabels = { available: 'Sẵn sàng', charging: 'Đang sạc', maintenance: 'Bảo trì',
  offline: 'Mất kết nối', faulted: 'Có lỗi', unknown: 'Chưa xác định' };
const sessionLabels = { active: 'Chờ trụ bắt đầu', charging: 'Đang sạc', completed: 'Hoàn tất',
  stopped: 'Đã dừng', faulted: 'Dừng do lỗi', interrupted: 'Gián đoạn' };
const isOpen = session => ['active', 'charging'].includes(session.status);
const number = (value, unit, digits = 2) => Number.isFinite(value)
  ? value.toLocaleString('vi-VN', { maximumFractionDigits: digits }) + ' ' + unit : '—';
const energy = value => value > 0 && value < 0.001
  ? number(value * 1000000, 'mWh', 6) : number(value, 'kWh', 6);
const dateTime = value => new Date(value).toLocaleString('vi-VN');

function Stat({ label, value }) {
  return <div className="min-w-0 rounded-lg bg-slate-50 p-3">
    <dt className="text-xs text-slate-600">{label}</dt>
    <dd className="mt-1 font-semibold tabular-nums text-slate-900">{value}</dd>
  </div>;
}

export default function LiveMonitor({ token, onUnauthorized }) {
  const { id } = useParams();
  const stationId = encodeURIComponent(id);
  const [sessionFilter, setSessionFilter] = useState('all');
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
    const visible = items.filter(session => sessionFilter === 'all' ||
      (sessionFilter === 'open' ? isOpen(session) : session.receipt?.dueVnd > 0))
      .sort((a, b) => (b.endedAt || b.updatedAt || '').localeCompare(a.endedAt || a.updatedAt || ''));
    if (!visible.length) return <p className="py-2 text-sm text-slate-500">
      {items.length ? 'Không có phiên theo bộ lọc.' : 'Chưa có phiên sạc.'}
    </p>;
    return <ul className="space-y-3">
      {visible.map(session => {
        const receipt = session.receipt;
        const open = isOpen(session);
        const time = receipt?.endedAt || session.endedAt;
        const raw = receipt?.energyChargeBeforeRoundingVnd;
        const paymentLabel = receipt?.dueVnd > 0 ? 'Chờ thanh toán'
          : receipt?.totalVnd === 0 ? 'Không phát sinh phí'
            : receipt?.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa xác nhận';
        return <li key={session.id} className="space-y-3 rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={open ? 'rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800'
              : 'rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700'}>{sessionLabels[session.status] || session.status}</span>
            {receipt && <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-900">{paymentLabel}</span>}
            <span className="break-all font-mono text-xs text-slate-500" title="Mã phiên">{session.id}</span>
          </div>
          <p className="text-sm text-slate-600">{time ? `Kết thúc lúc ${dateTime(time)}` : describeUpdate(session.updatedAt)}</p>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Điện tiêu thụ" value={energy(receipt?.energyKwh ?? session.energyKwh)} />
            <Stat label="Thời gian" value={session.elapsedSec != null ? `${Math.floor(session.elapsedSec / 60)} phút ${session.elapsedSec % 60} giây` : '—'} />
            <Stat label={receipt ? 'Công suất trung bình' : 'Công suất tức thời'} value={number(receipt ? receipt.averagePowerW : session.powerW, 'W', 4)} />
            {receipt && <>
              <Stat label="Tổng phí" value={number(receipt.totalVnd, 'đ', 0)} />
              <Stat label="Đã thu" value={number(receipt.collectedVnd, 'đ', 0)} />
              <Stat label="Còn phải trả" value={number(receipt.dueVnd, 'đ', 0)} />
            </>}
          </dl>
          {receipt?.totalVnd === 0 && raw > 0 && <p className="text-sm text-slate-600">Tiền điện trước làm tròn {raw < 0.000001 ? '< 0,000001 đ' : number(raw, 'đ', 6)}.</p>}
          {session.stopRequestedAt && open && <p>Đang chờ thiết bị xác nhận dừng.</p>}
          {session.source === 'device' && !session.stopRequestedAt && open && (
            <button disabled={pending} className="rounded border border-red-700 px-3 py-1 text-red-700" onClick={() => stop(session.id)}>Dừng sạc khẩn cấp từ xa</button>
          )}
        </li>;
      })}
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Trụ sạc {chargers.data ? `(${chargers.data.length})` : ''}</h2>
        <label className="flex items-center gap-2 text-sm font-medium">Lọc phiên
          <select className="rounded-lg border border-slate-300 bg-white px-3 py-2" value={sessionFilter}
            onChange={event => setSessionFilter(event.target.value)}>
            <option value="all">Tất cả</option>
            <option value="open">Đang mở</option>
            <option value="due">Chờ thanh toán</option>
          </select>
        </label>
      </div>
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
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Trụ {charger.code || charger.id}</h3>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{chargerLabels[charger.status] || charger.status}</span>
          </div>
          <p className="mb-3 text-sm text-slate-600">{describeUpdate(charger.updatedAt)}</p>
                    <p>{charger.offline ? 'Mất kết nối thiết bị' : charger.source === 'device' ? 'Dữ liệu thiết bị' : 'Chưa có dữ liệu đo từ thiết bị'}</p>
          <p>Relay {charger.relayClosed == null ? 'chưa rõ' : charger.relayClosed ? 'đóng' : 'ngắt'}</p>
      {charger.source === 'device' && !charger.offline && <p>{charger.voltage ?? '—'} V · {charger.current ?? '—'} A · {charger.temperature ?? '—'} °C{charger.powerW != null && ` · ${charger.powerW} W`}</p>}
          {charger.monitoringOnly && <p className="text-sm text-slate-600">Chỉ giám sát. RFID và relay do trụ điều khiển.</p>}
          {charger.deviceManaged && !charger.monitoringOnly && <button disabled={pending} className="my-2 rounded border px-2 py-1"
            onClick={() => mutate('/admin/chargers/' + encodeURIComponent(charger.id) + '/maintenance', 'PATCH', { maintenance: !(charger.maintenance ?? charger.status === 'maintenance') })}>
            {(charger.maintenance ?? charger.status === 'maintenance') ? 'Tắt bảo trì' : 'Bật bảo trì'}
          </button>}
          <h4 className="mb-2 mt-4 font-semibold">Phiên sạc</h4>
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
