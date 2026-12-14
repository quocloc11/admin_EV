import PairingSetup from '../components/PairingSetup';
import DeviceSetup from '../components/DeviceSetup';
import { BusyButton, LoadingStatus } from '../components/Loading';
import { useConfirm } from '../components/useConfirm';
import { Activity, ArrowLeft, ChevronDown, CircleAlert, MapPin, PlugZap, Plus, ShieldCheck, Wrench } from 'lucide-react';
import { useState } from 'react';
import { api } from '../services/api';
import { AlertList } from './AlertList';
import { Link, useParams } from 'react-router-dom';
import { describeUpdate, useMonitor } from '../services/useMonitor';

const chargerLabels = { reserved: 'Đang giữ phiên', available: 'Sẵn sàng', charging: 'Đang sạc', maintenance: 'Bảo trì',
  offline: 'Mất kết nối', faulted: 'Có lỗi', unknown: 'Chưa xác định' };
const sessionLabels = { active: 'Chờ trụ bắt đầu', charging: 'Đang sạc', completed: 'Hoàn tất',
  stopped: 'Đã dừng', faulted: 'Dừng do lỗi', interrupted: 'Gián đoạn' };
const isOpen = session => ['active', 'charging'].includes(session.status);
const number = (value, unit, digits = 2) => Number.isFinite(value)
  ? value.toLocaleString('vi-VN', { maximumFractionDigits: digits }) + ' ' + unit : '—';
const energy = value => value > 0 && value < 0.001
  ? number(value * 1000000, 'mWh', 6) : number(value, 'kWh', 6);
const dateTime = value => new Date(value).toLocaleString('vi-VN');

const tones = {
  ready: 'bg-emerald-50 text-emerald-800 ring-emerald-200/80',
  live: 'bg-sky-50 text-sky-800 ring-sky-200/80',
  warning: 'bg-amber-50 text-amber-900 ring-amber-200/80',
  danger: 'bg-rose-50 text-rose-800 ring-rose-200/80',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/80',
};
const chargerTone = { reserved: 'warning', available: 'ready', charging: 'live', maintenance: 'warning', offline: 'danger', faulted: 'danger' };
const stationLabel = { active: 'Đang hoạt động', maintenance: 'Bảo trì', overloaded: 'Quá tải', damaged: 'Có lỗi', offline: 'Ngoại tuyến' };
const stationTone = { active: 'ready', maintenance: 'warning', overloaded: 'warning', damaged: 'danger', offline: 'danger' };
const pageSize = 8;
const control = 'min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800';

function Badge({ tone = 'neutral', children }) {
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>
    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{children}
  </span>;
}

function Stat({ label, value }) {
  return <div className="min-w-0 rounded-xl bg-slate-50 px-3 py-2.5">
    <dt className="text-xs font-medium text-slate-600">{label}</dt>
    <dd className="mt-1 break-words text-sm font-bold tabular-nums text-slate-900">{value}</dd>
  </div>;
}

function ChargingDevice({ charger, pending, maintenanceBusy, onMaintenance, keyBusy, onDeviceKey, statusLabel, showSimulatedVoltage, onWifiSetup }) {
  const [wifiOpen, setWifiOpen] = useState(false);
  const [wifiRequested, setWifiRequested] = useState(false);
  const wifiPath = '/admin/chargers/' + encodeURIComponent(charger.id) + '/wifi-setup';
  const wifiBusy = pending === wifiPath;
  const wifiReady = charger.supportsWifiSetup && !charger.offline && charger.relayClosed === false &&
    !['charging', 'reserved'].includes(charger.status);
  const isMaintenance = charger.maintenance ?? charger.status === 'maintenance';
  const live = charger.source === 'device' && !charger.offline && charger.status !== 'offline';
  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><PlugZap size={20} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h3 className="break-all font-bold text-slate-950">{charger.code || charger.id}</h3>
            <p className="text-xs text-slate-600">{charger.lastSeenAt ? (live ? 'Đã kết nối · ' : 'Lần cuối · ') + describeUpdate(charger.lastSeenAt) : 'Chưa nhận tín hiệu thiết bị'}</p>
          </div>
        </div>
        <Badge tone={chargerTone[charger.status]}>{statusLabel || chargerLabels[charger.status] || 'Chưa xác định'}</Badge>
      </div>
      {live ? <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
        <Stat label="Điện áp đo" value={number(charger.voltage, 'V', 3)} />
        {showSimulatedVoltage && <Stat label="Điện áp mô phỏng" value={number(charger.simulatedVoltage, 'V', 1)} />}
        <Stat label="Dòng điện" value={number(charger.current, 'A', 4)} />
        <Stat label="Công suất" value={number(charger.powerW, 'W', 3)} />
        <Stat label="Nhiệt độ" value={number(charger.temperature, '°C', 1)} />
      </dl> : <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{charger.offline ? 'Trụ đang mất kết nối.' : 'Chưa có số đo từ thiết bị.'}</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="text-xs font-medium text-slate-600">
          Relay {charger.relayClosed == null ? 'chưa rõ' : charger.relayClosed ? 'đang đóng' : 'đã ngắt'}
          {charger.monitoringOnly ? ' · Chỉ giám sát' : ''}
        </div>
        {charger.deviceManaged && <button type="button" aria-expanded={wifiOpen}
          onClick={() => setWifiOpen(value => !value)}
          className="rounded-lg border border-teal-200 px-2.5 py-1.5 text-xs font-semibold text-teal-900">
          Kết nối Wi-Fi
        </button>}
        <BusyButton busy={keyBusy} busyLabel="Đang cấp khóa…" disabled={Boolean(pending) || charger.relayClosed === true || ['charging', 'reserved'].includes(charger.status)}
          onClick={() => onDeviceKey(charger)} className="rounded-lg border border-teal-200 px-2.5 py-1.5 text-xs font-semibold text-teal-900">
          {charger.monitoringOnly ? 'Đổi khóa ESP32' : 'Ghép / Thay ESP32'}
        </BusyButton>
        {charger.deviceManaged && !charger.monitoringOnly && <BusyButton busy={maintenanceBusy} busyLabel="Đang cập nhật…" disabled={Boolean(pending)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          onClick={() => onMaintenance(charger.id, !isMaintenance)}>
          <Wrench size={14} aria-hidden="true" /> {isMaintenance ? 'Tắt bảo trì' : 'Bật bảo trì'}
        </BusyButton>}
      </div>
      {wifiOpen && <section aria-label={'Cấu hình Wi-Fi cho ' + (charger.code || charger.id)}
        className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-slate-800">
        {wifiReady ? <BusyButton busy={wifiBusy} busyLabel="Đang gửi lệnh…" disabled={Boolean(pending)}
          onClick={async () => { setWifiRequested(await onWifiSetup(wifiPath)); }}
          className="rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white">Bật điểm phát ESP32</BusyButton>
          : <p>{charger.offline
            ? 'Trụ đang ngoại tuyến. Đợi TFT hiện EV-Setup hoặc mở chế độ cài đặt tại trụ.'
            : !charger.supportsWifiSetup
              ? 'Nạp firmware hỗ trợ cấu hình Wi-Fi và đợi trụ gửi dữ liệu trước khi bật từ Admin.'
              : 'Dừng phiên sạc và đợi trụ báo relay đã ngắt để bật điểm phát từ Admin.'}</p>}
        {wifiRequested && <p role="status">Đã gửi yêu cầu. Xem tên mạng và mật khẩu trên TFT của trụ.</p>}
        <ol className="list-decimal space-y-1 pl-5">
          <li>Trên điện thoại, kết nối mạng <strong>EV-Setup</strong> theo tên và mật khẩu trên TFT.</li>
          <li>Mở trang ESP32, nhập Wi-Fi 2.4 GHz muốn dùng và bấm <strong>Lưu và kết nối</strong>.</li>
        </ol>
        <a href="http://192.168.4.1/" target="_blank" rel="noreferrer"
          className="inline-flex rounded-lg border border-teal-300 bg-white px-3 py-2 text-xs font-semibold text-teal-900">
          Mở trang cấu hình ESP32
        </a>
      </section>}
    </article>
  );
}

function SessionRow({ session, charger, pending, onStop, onVoid, onCancel, onReconcile }) {
  const sessionPath = '/admin/sessions/' + encodeURIComponent(session.id);
  const [closeReason, setCloseReason] = useState('');
  const [voidOpen, setVoidOpen] = useState(false);
  const [reason, setReason] = useState('');
  const receipt = session.receipt;
  const open = isOpen(session);
  const time = receipt?.endedAt || session.endedAt;
  const raw = receipt?.energyChargeBeforeRoundingVnd;
  const billingScale = receipt?.billingScale ?? session.billingScale;
  const billedKwh = receipt?.billedEnergyKwh ?? session.billedEnergyKwh;
  const voided = receipt?.paymentStatus === 'voided';
  const canVoid = !open && ['pending', 'due'].includes(receipt?.paymentStatus) && receipt.dueVnd > 0;
  const paymentLabel = voided ? 'Đã hủy khoản phải thu' : receipt?.dueVnd > 0 ? 'Chờ thanh toán'
    : receipt?.totalVnd === 0 ? 'Không phát sinh phí'
      : receipt?.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa xác nhận';
  const paymentTone = receipt?.dueVnd > 0 ? 'warning' : receipt?.paymentStatus === 'paid' && receipt.totalVnd > 0 ? 'ready' : 'neutral';
  return <li className="px-3 sm:px-5">
    <details className="group">
      <summary className="flex min-w-0 cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-2 py-3.5 outline-offset-2 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 basis-40">
          <span className="block break-all text-sm font-semibold text-slate-950">{charger?.code || (charger ? charger.id : 'Trụ chưa xác định')}</span>
          <span className="block text-xs text-slate-600">{time ? `Kết thúc ${dateTime(time)}` : describeUpdate(session.updatedAt)}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <Badge tone={open ? 'live' : session.status === 'faulted' ? 'danger' : 'neutral'}>{sessionLabels[session.status] || session.status}</Badge>
          {receipt && <Badge tone={paymentTone}>{paymentLabel}</Badge>}
        </span>
        <span className="ml-auto text-right text-sm font-bold tabular-nums text-slate-950">
          {receipt ? number(receipt.dueVnd > 0 ? receipt.dueVnd : receipt.totalVnd, '₫', 0) : energy(session.energyKwh)}
        </span>
        <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-2 px-2 pb-4">
        <p className="break-all font-mono text-xs text-slate-600">Mã phiên {session.id}</p>
        <dl className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          <Stat label="Điện năng đo" value={energy(receipt?.energyKwh ?? session.energyKwh)} />
          {billingScale > 1 && <Stat label="Điện năng tính phí" value={energy(billedKwh)} />}
          {billingScale > 1 && open && <Stat label="Công suất quy đổi"
            value={number(Number.isFinite(session.powerW) ? session.powerW * billingScale / 1000 : null, 'kW', 3)} />}
          <Stat label="Thời gian" value={session.elapsedSec != null ? `${Math.floor(session.elapsedSec / 60)} phút ${session.elapsedSec % 60} giây` : '—'} />
          <Stat label={receipt ? 'Công suất trung bình' : 'Công suất tức thời'} value={number(receipt ? receipt.averagePowerW : session.powerW, 'W', 4)} />
          {receipt && <>
            <Stat label="Tổng phí" value={number(receipt.totalVnd, '₫', 0)} />
            <Stat label="Đã thu" value={number(receipt.collectedVnd, '₫', 0)} />
            <Stat label="Còn phải trả" value={number(receipt.dueVnd, '₫', 0)} />
          </>}
        </dl>
        {billingScale > 1 && <p className="text-xs font-medium text-amber-900">Tính phí theo hệ số ×{billingScale.toLocaleString('vi-VN')}</p>}
        {voided && <p className="break-words text-sm text-slate-700">
          Đã hủy {number(receipt.voidedVnd, '₫', 0)}
          {receipt.voidedAt ? ` · ${dateTime(receipt.voidedAt)}` : ''}
          {session.voidReason ? ` · Lý do: ${session.voidReason}` : ''}
        </p>}
        {canVoid && (voidOpen ? <form className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3"
          onSubmit={async event => {
            event.preventDefault();
            if (await onVoid(session.id, { reason: reason.trim(), expectedDueVnd: receipt.dueVnd })) {
              setVoidOpen(false);
              setReason('');
            }
          }}>
          <p className="text-sm text-amber-950">Xác nhận hủy {number(receipt.dueVnd, '₫', 0)} còn phải thu. Khoản đã thu vẫn được giữ trong lịch sử.</p>
          <label className="flex flex-col gap-1 text-sm font-medium">Lý do hủy
            <textarea className="rounded-lg border border-amber-300 bg-white p-2" value={reason} maxLength={250}
              rows={2} onChange={event => setReason(event.target.value)} required />
          </label>
          <div className="flex flex-wrap gap-2">
            <BusyButton type="submit" busy={pending === sessionPath + '/void-receivable'} busyLabel="Đang hủy khoản thu…" disabled={Boolean(pending) || !reason.trim()} className="rounded-lg bg-amber-800 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Xác nhận hủy khoản thu</BusyButton>
            <button type="button" disabled={Boolean(pending)} className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm" onClick={() => setVoidOpen(false)}>Quay lại</button>
          </div>
        </form> : <button type="button" disabled={Boolean(pending)} onClick={() => setVoidOpen(true)}
          className="rounded-lg border border-amber-200 px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-50">Hủy khoản phải thu</button>)}
        {receipt?.totalVnd === 0 && raw > 0 && <p className="text-xs text-slate-600">
          Tiền điện trước làm tròn {raw < 0.000001 ? '< 0,000001 ₫' : number(raw, '₫', 6)}.
        </p>}
      </div>
    </details>
    {session.stopRequestedAt && open && <p className="px-2 pb-3 text-sm text-amber-800">Đang chờ thiết bị xác nhận dừng.</p>}
    {session.status === 'active' && session.stopRequestedAt && charger?.relayClosed === false && !charger.offline &&
      <div className="px-2 pb-3">
        <BusyButton busy={pending === sessionPath + '/cancel-unstarted'} busyLabel="Đang hủy phiên…" disabled={Boolean(pending)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold"
          onClick={() => onCancel(session.id)}>Hủy phiên chưa bắt đầu</BusyButton>
      </div>}
    {session.reason === 'unstarted_cancelled' && <p className="px-2 pb-3 text-xs text-slate-600">Phiên chờ đã được hủy.</p>}
    {session.status === 'charging' && session.stopRequestedAt && charger?.relayClosed === false && !charger.offline &&
      <form className="mx-2 mb-3 space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3"
        onSubmit={event => { event.preventDefault(); if (closeReason.trim()) onReconcile(session.id, closeReason.trim()); }}>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">Lý do đóng phiên gián đoạn
          <input className={control} value={closeReason} onChange={event => setCloseReason(event.target.value)}
            maxLength={250} disabled={Boolean(pending)} required />
        </label>
        <BusyButton type="submit" busy={pending === sessionPath + '/close-interrupted'} busyLabel="Đang đóng phiên…"
          disabled={Boolean(pending) || !closeReason.trim()}
          className="rounded-lg bg-amber-800 px-3 py-2 text-sm font-semibold text-white">Đóng phiên gián đoạn, không thu phí</BusyButton>
      </form>}
    {session.reason === 'admin_interrupted_close' &&
      <p className="px-2 pb-3 text-sm text-slate-600">Đã đối soát và đóng phiên gián đoạn. Giữ số đo, miễn thu phí.</p>}
    {session.source === 'device' && !session.stopRequestedAt && open && <div className="px-2 pb-3">
      <BusyButton busy={pending === sessionPath + '/remote-stop'} busyLabel="Đang gửi lệnh dừng…" disabled={Boolean(pending)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50"
        onClick={() => onStop(session.id)}>Dừng sạc khẩn cấp từ xa</BusyButton>
    </div>}
  </li>;
}

export default function LiveMonitor(props) {
  const { id } = useParams();
  return <StationDetail key={id} id={id} {...props} />;
}

function StationDetail({ id, token, onUnauthorized }) {
  const ask = useConfirm();
  const stationId = encodeURIComponent(id);
  const [sessionFilter, setSessionFilter] = useState('all');
  const [chargerFilter, setChargerFilter] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [revision, setRevision] = useState(0);
  const [setup, setSetup] = useState(null);
  const [pending, setPending] = useState(null);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const alerts = useMonitor(`/admin/alerts?stationId=${stationId}`, token, onUnauthorized, revision, 30000);
  const stations = useMonitor('/admin/stations', token, onUnauthorized, revision, 60000);
  const chargers = useMonitor(`/chargers?stationId=${stationId}`, token, onUnauthorized, revision);
  const sessions = useMonitor(`/admin/stations/${stationId}/sessions`, token, onUnauthorized, revision, 30000);
  const station = stations.data?.find(item => item.id === id);
  const error = stations.error || chargers.error || sessions.error;
  const devices = chargers.data || [];
  const deviceById = new Map(devices.map(charger => [charger.id, charger]));
  const allSessions = sessions.data || [];
  const openCount = allSessions.filter(isOpen).length;
  const dueCount = allSessions.filter(session => session.receipt?.dueVnd > 0).length;
  const filtered = allSessions.filter(session =>
    (!chargerFilter || session.chargerId === chargerFilter) &&
    (sessionFilter === 'all' || (sessionFilter === 'open' ? isOpen(session) : session.receipt?.dueVnd > 0)))
    .sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) ||
      (b.endedAt || b.updatedAt || '').localeCompare(a.endedAt || a.updatedAt || ''));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const status = String(station?.status || '').toLowerCase();

  async function mutate(path, method, body) {
    if (pending) return false;
    setPending(path);
    setMessage('');
    setActionError('');
    try {
      const { data } = await api(path, { method, body, token });
      if (data?.deviceKey || data?.pairingCode) setSetup(data);
      setRevision(value => value + 1);
      if (body?.code) { setCode(''); setAdding(false); }
      if (path.endsWith('/wifi-setup') || data?.pairingCode) return true;
      setMessage(path.endsWith('/close-interrupted') ? 'Đã đóng phiên gián đoạn và giải phóng khóa tài khoản.' : path.endsWith('/device-key') ? 'Đã cấp khóa. Nạp cấu hình mới để trụ kết nối lại.' : path.endsWith('/cancel-unstarted') ? 'Đã hủy phiên chờ và giải phóng trụ.' : path.endsWith('/void-receivable') ? 'Đã hủy khoản phải thu.' : body?.code ? 'Đã thêm trụ vào trạm.' : method === 'POST' ? 'Đã gửi yêu cầu dừng. Chờ thiết bị xác nhận relay đã ngắt.' : 'Đã cập nhật chế độ bảo trì.');
      return true;
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setActionError(error.message);
      return false;
    } finally {
      setPending(null);
    }
  }

  async function provision(charger) {
    const enableStation = station?.deviceProtocol !== 'v2' && !charger?.monitoringOnly;
    if (setup || enableStation || charger?.deviceManaged) {
      const details = [
        charger?.deviceManaged && (charger.monitoringOnly
          ? 'Khóa hiện tại hết hiệu lực ngay khi đổi khóa.'
          : 'Xác nhận trụ đã ngừng cấp điện. Khi ESP32 mới ghép thành công, khóa của board cũ sẽ hết hiệu lực.'),
        enableStation && 'Thao tác này bật giao thức phiên sạc ESP32 v2 cho trạm. Chỉ tiếp tục khi các thiết bị của trạm đã sẵn sàng chuyển sang v2.',
        setup && 'Cấu hình đang hiển thị sẽ được thay bằng cấu hình mới.',
      ].filter(Boolean).join(' ');
      if (!await ask({ title: charger?.monitoringOnly ? 'Đổi khóa ESP32' : 'Cấp mã ghép ESP32',
        confirmLabel: 'Xác nhận', danger: Boolean(charger?.deviceManaged), description: details })) return;
    }
    if (charger) {
      await mutate('/admin/chargers/' + encodeURIComponent(charger.id) + (charger.monitoringOnly ? '/device-key' : '/enrollment'), 'POST', { enableStation });
    } else {
      await mutate('/admin/stations/' + stationId + '/chargers', 'POST', { code: code.trim(), provision: 'pairing', enableStation });
    }
  }

  async function stop(sessionId) {
    if (await ask({ title: 'Dừng sạc từ xa', confirmLabel: 'Gửi lệnh dừng', danger: true,
      description: 'Thiết bị sẽ nhận yêu cầu dừng. Phiên chỉ kết thúc khi thiết bị xác nhận relay đã ngắt.' })) {
      mutate('/admin/sessions/' + encodeURIComponent(sessionId) + '/remote-stop', 'POST');
    }
  }

  return (
    <section className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <header className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 px-4 py-5 text-white sm:p-7">
        <Link to="/admin/stations" className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-teal-200 hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> Danh sách trạm
        </Link>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="break-words text-3xl font-bold tracking-tight">{station?.name || 'Chi tiết trạm'}</h1>
            {station?.location && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-300"><MapPin size={15} aria-hidden="true" />{station.location}</p>}
          </div>
          {station && <Badge tone={stationTone[status]}>{stationLabel[status] || 'Chưa xác định'}</Badge>}
        </div>
        {station?.billingScale > 1 && <p className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-950">
          Trạm đang thu tiền theo điện năng quy đổi ×{station.billingScale.toLocaleString('vi-VN')}.
        </p>}
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['Tổng số trụ', chargers.data ? devices.length : '—'],
            ['Trụ sẵn sàng', chargers.data ? devices.filter(item => item.status === 'available' && !item.monitoringOnly && !item.offline).length : '—'],
            ['Phiên đang mở', sessions.data ? openCount : '—'],
            ['Chờ thanh toán', sessions.data ? dueCount : '—'],
          ].map(([label, value]) => <div key={label} className="rounded-xl bg-white/10 px-3 py-2.5">
            <dt className="text-xs font-medium text-slate-300">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
          </div>)}
        </dl>
      </header>

      {(error || actionError) && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{actionError || error}</p>}
      {message && <p role="status" className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{message}</p>}

      <section aria-labelledby="charging-devices" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="charging-devices" className="text-xl font-bold text-slate-950">Trụ sạc</h2>
          {station && <button type="button" aria-expanded={adding} aria-controls="station-charger-form"
            onClick={() => setAdding(value => !value)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white hover:bg-teal-800">
            <Plus size={16} aria-hidden="true" /> Thêm trụ
          </button>}
        </div>
        {station && <form id="station-charger-form" hidden={!adding}
          className="rounded-xl border border-slate-200 bg-white p-3"
          onSubmit={event => {
            event.preventDefault();
            if (code.trim()) provision();
          }}>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold text-slate-700">Mã trụ
              <input className={control} value={code} onChange={event => setCode(event.target.value)} maxLength={40} required />
            </label>
            <BusyButton type="submit" busy={pending === '/admin/stations/' + stationId + '/chargers'} busyLabel="Đang lưu trụ…" className="min-h-10 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
              disabled={Boolean(pending) || !code.trim()}>Tạo trụ và cấp cấu hình</BusyButton>
          </div>
        </form>}
        {setup && (setup.pairingCode
          ? <PairingSetup key={setup.pairingCode} device={setup} onClose={() => setSetup(null)} />
          : <DeviceSetup key={setup.id} device={setup} onClose={() => setSetup(null)} />)}
        {!chargers.data && !chargers.error && <LoadingStatus>Đang tải trụ sạc…</LoadingStatus>}
        {chargers.data?.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">Chưa có trụ đăng ký.</p>}
        <div className="grid gap-3 xl:grid-cols-2">
          {devices.map(charger => <ChargingDevice key={charger.id} charger={charger} pending={pending}
            onWifiSetup={path => mutate(path, 'POST')}
            onDeviceKey={provision} keyBusy={pending === '/admin/chargers/' + encodeURIComponent(charger.id) + (charger.monitoringOnly ? '/device-key' : '/enrollment')}
            statusLabel={charger.deviceManaged && !charger.lastSeenAt ? 'Chờ kết nối ESP32' : undefined}
            maintenanceBusy={pending === '/admin/chargers/' + encodeURIComponent(charger.id) + '/maintenance'} showSimulatedVoltage={station?.billingScale > 1}
            onMaintenance={(chargerId, maintenance) => mutate('/admin/chargers/' + encodeURIComponent(chargerId) + '/maintenance', 'PATCH', { maintenance })} />)}
        </div>
      </section>

      <section aria-labelledby="station-sessions" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-800"><Activity size={20} aria-hidden="true" /></span>
            <div><h2 id="station-sessions" className="text-xl font-bold text-slate-950">Phiên sạc</h2>
              {sessions.data && <p className="text-xs text-slate-600">{filtered.length} / {allSessions.length} phiên</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">Trụ sạc
              <select className={`max-w-44 ${control}`} value={chargerFilter} onChange={event => { setChargerFilter(event.target.value); setPage(1); }}>
                <option value="">Tất cả trụ</option>
                {devices.map(charger => <option key={charger.id} value={charger.id}>{charger.code || charger.id}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">Trạng thái phiên
              <select className={control} value={sessionFilter} onChange={event => { setSessionFilter(event.target.value); setPage(1); }}>
                <option value="all">Tất cả phiên</option><option value="open">Đang mở</option><option value="due">Chờ thanh toán</option>
              </select>
            </label>
          </div>
        </header>
        {sessions.data ? (visible.length ? <ul className="divide-y divide-slate-100">
          {visible.map(session => <SessionRow key={session.id} session={session} charger={deviceById.get(session.chargerId)} pending={pending} onStop={stop}
            onCancel={async sessionId => {
              if (await ask({ title: 'Hủy phiên chưa bắt đầu', confirmLabel: 'Hủy phiên',
                description: 'Chỉ xác nhận nếu đã kiểm tra relay đang ngắt và phiên này chưa từng cấp điện.' })) {
                mutate('/admin/sessions/' + encodeURIComponent(sessionId) + '/cancel-unstarted', 'POST', { confirmed: true });
              }
            }}
            onReconcile={async (sessionId, reason) => {
              if (await ask({ title: 'Đóng phiên gián đoạn', confirmLabel: 'Xác nhận đóng phiên', danger: true,
                description: 'Hãy xác nhận đầu ra đã ngắt tại trụ. Hệ thống giữ số đo và ghi lý do, sau đó giải phóng trụ và tài khoản. Phiên này sẽ được miễn thu phí.' })) {
                await mutate('/admin/sessions/' + encodeURIComponent(sessionId) + '/close-interrupted', 'POST', { confirmed: true, reason });
              }
            }}
            onVoid={(sessionId, body) => mutate('/admin/sessions/' + encodeURIComponent(sessionId) + '/void-receivable', 'POST', body)} />)}
        </ul> : <p className="p-5 text-sm text-slate-600">{allSessions.length ? 'Không có phiên phù hợp với bộ lọc.' : 'Chưa có phiên sạc.'}</p>)
          : !sessions.error && <LoadingStatus className="p-5">Đang tải phiên sạc…</LoadingStatus>}
        {pageCount > 1 && <nav aria-label="Phân trang phiên sạc" className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm sm:px-5">
          <p className="text-slate-600">Trang {currentPage}/{pageCount}</p>
          <div className="flex gap-2">
            <button type="button" className={`${control} disabled:opacity-50`} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trước</button>
            <button type="button" className={`${control} disabled:opacity-50`} disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Sau</button>
          </div>
        </nav>}
      </section>

      <section aria-labelledby="station-alerts" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm sm:p-5">
        <h2 id="station-alerts" className="flex items-center gap-2 text-lg font-bold text-slate-950">
          {alerts.data?.length ? <CircleAlert size={19} className="text-amber-700" aria-hidden="true" />
            : <ShieldCheck size={19} className="text-slate-500" aria-hidden="true" />} Cảnh báo an toàn
        </h2>
        <AlertList alerts={alerts} />
      </section>
    </section>
  );
}
