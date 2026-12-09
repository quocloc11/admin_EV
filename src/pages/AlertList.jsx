import { LoadingStatus } from '../components/Loading';
import { describeUpdate } from '../services/useMonitor';

import { overloadTestStatus } from '../services/alertStatus';

const alertLabels = { overload_test: 'Mô phỏng quá tải từ xa', overcurrent: 'Quá dòng tại trụ', meter_fault: 'Lỗi đọc công tơ tại trụ' };

export function AlertList({ alerts }) {
  if (alerts.error) return <p role="alert">{alerts.error}</p>;
  if (!alerts.data) return <LoadingStatus>Đang tải cảnh báo…</LoadingStatus>;
  if (!alerts.data.length) return <p>Chưa có cảnh báo thiết bị.</p>;
  return <ul className="divide-y">{alerts.data.map(alert => (
    <li key={alert.id} className="py-2">
      <strong>{alertLabels[alert.reason] || alert.reason}</strong> · Trạm {alert.stationId || '—'} · Trụ {alert.chargerId || '—'}
      {alert.reason === 'overload_test' ? <p>{overloadTestStatus(alert)} · {new Date(alert.resolvedAt || alert.createdAt).toLocaleString('vi-VN')}</p>
        : <p>{alert.voltage ?? '—'} V · {alert.current ?? '—'} A · {alert.temperature ?? '—'} °C · {describeUpdate(alert.createdAt)}</p>}
    </li>
  ))}</ul>;
}
