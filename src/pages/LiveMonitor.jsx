import { Link, useParams } from 'react-router-dom';
import { describeUpdate, useMonitor } from '../services/useMonitor';

export default function LiveMonitor({ token, onUnauthorized }) {
  const { id } = useParams();
  const stationId = encodeURIComponent(id);
  const stations = useMonitor('/admin/stations', token, onUnauthorized);
  const chargers = useMonitor(`/chargers?stationId=${stationId}`, token, onUnauthorized);
  const sessions = useMonitor(`/admin/stations/${stationId}/sessions`, token, onUnauthorized);
  const station = stations.data?.find(item => item.id === id);
  const error = stations.error || chargers.error || sessions.error;
  const orphanSessions = sessions.data?.filter(session => !chargers.data?.some(charger => charger.id === session.chargerId));

  function renderSessions(items) {
    if (!sessions.data) return <p>Đang tải phiên sạc…</p>;
    if (!items.length) return <p>Chưa có phiên sạc.</p>;
    return <ul className="divide-y divide-slate-100">
      {items.map(session => (
        <li key={session.id} className="py-2">
          <span className="font-medium">{session.id}</span> · {session.status}
          <p className="text-sm text-slate-600">{describeUpdate(session.updatedAt)}</p>
        </li>
      ))}
    </ul>;
  }

  return (
    <section className="mx-auto max-w-5xl space-y-4 p-8">
      <Link to="/stations" className="text-blue-700">← Danh sách trạm</Link>
      <h1 className="text-3xl font-bold">{station?.name || id}</h1>
      {station && <p>{station.status} · {describeUpdate(station.updatedAt)}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <p>Giám sát trạng thái chỉ đọc.</p>
      <h2 className="text-xl font-semibold">Trụ sạc {chargers.data ? `(${chargers.data.length})` : ''}</h2>
      {!chargers.data && !chargers.error && <p>Đang tải trụ sạc…</p>}
      {chargers.data?.length === 0 && <p>Chưa có trụ đăng ký.</p>}
      {chargers.data?.map(charger => (
        <article key={charger.id} className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="font-bold">Trụ {charger.code || charger.id} · {charger.status}</h3>
          <p className="mb-3 text-sm text-slate-600">{describeUpdate(charger.updatedAt)}</p>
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
    </section>
  );
}
