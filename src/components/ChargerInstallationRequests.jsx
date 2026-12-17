import { useState } from 'react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';
import { BusyButton } from './Loading';
import { useConfirm } from './useConfirm';

const labels = {
  activated: 'Đã kích hoạt ESP32', pending: 'Chờ duyệt', approved: 'Chờ người lắp kích hoạt', rejected: 'Đã từ chối', paired: 'ESP32 đã nhận cấu hình',
};

export default function ChargerInstallationRequests({ stationId, station, stations = [], token, onUnauthorized, onDecision }) {
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const ask = useConfirm();
  const path = stationId ? '/admin/stations/' + encodeURIComponent(stationId) + '/charger-requests' : '/admin/charger-requests';
  const requests = useMonitor(path, token, onUnauthorized, revision, 15000);

  async function decide(item, decision) {
    const targetStation = station ?? stations.find(entry => entry.id === item.stationId);
    const approve = decision === 'approved';
    if (!await ask({
      title: approve ? 'Duyệt lắp trụ' : 'Từ chối lắp trụ',
      confirmLabel: approve ? 'Duyệt yêu cầu' : 'Từ chối yêu cầu',
      description: approve
        ? `Cho phép ${item.ownerEmail || 'người gửi'} kích hoạt trụ ${item.code}.${targetStation?.deviceProtocol === 'v2' ? '' : ' Hệ thống sẽ bật giao thức ESP32 v2 cho trạm.'}`
        : `Yêu cầu lắp trụ ${item.code} sẽ được đánh dấu đã từ chối.`,
      danger: !approve,
    })) return;
    setBusy(item.id);
    setError('');
    try {
      await api('/admin/stations/' + encodeURIComponent(item.stationId) + '/charger-requests/' + encodeURIComponent(item.id) + '/decision', { token, method: 'POST', body: { decision } });
      setRevision(value => value + 1);
      onDecision?.();
    } catch (failure) {
      if ([401, 403].includes(failure.status)) onUnauthorized();
      else setError(failure.message);
    } finally {
      setBusy(null);
    }
  }

  const pending = requests.data?.filter(item => item.status === 'pending').length;
  return <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <h2 className="font-semibold text-slate-950">Yêu cầu lắp trụ{pending ? ` · ${pending} chờ duyệt` : ''}</h2>
    {(error || requests.error) && <p role="alert" className="text-sm text-rose-800">{error || requests.error}</p>}
    {requests.data?.length === 0 && <p className="text-sm text-slate-600">Chưa có yêu cầu từ người lắp.</p>}
    {requests.data?.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-2">
      <div>
        <p className="font-medium">{item.code}{!stationId ? ` · ${stations.find(entry => entry.id === item.stationId)?.name || item.stationId}` : ''}</p>
        <p className="text-sm text-slate-600">{item.ownerEmail} · {item.remoteActivation && item.status === 'approved' ? 'Chờ trụ nhận cấu hình' : labels[item.status]}</p>
      </div>
      {item.status === 'pending' && <div className="flex gap-2">
        <BusyButton disabled={Boolean(busy)} busy={busy === item.id} busyLabel="Đang xử lý…"
          className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white" onClick={() => decide(item, 'approved')}>Duyệt</BusyButton>
        <button type="button" disabled={Boolean(busy)} className="rounded-lg border px-3 py-2 text-sm"
          onClick={() => decide(item, 'rejected')}>Từ chối</button>
      </div>}
    </div>)}
  </section>;
}
