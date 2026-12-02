import { describeUpdate } from '../services/useMonitor';

export function AlertList({ alerts }) {
  if (alerts.error) return <p role="alert">{alerts.error}</p>;
  if (!alerts.data) return <p>Đang tải cảnh báo…</p>;
  if (!alerts.data.length) return <p>Chưa có cảnh báo thiết bị.</p>;
  return <ul className="divide-y">{alerts.data.map(alert => (
    <li key={alert.id} className="py-2">
      <strong>{alert.reason}</strong> · Trạm {alert.stationId || '—'} · Trụ {alert.chargerId || '—'}
      <p>{alert.voltage ?? '—'} V · {alert.current ?? '—'} A · {alert.temperature ?? '—'} °C · {describeUpdate(alert.createdAt)}</p>
    </li>
  ))}</ul>;
}
