import { Link } from 'react-router-dom';
import { describeUpdate, useMonitor } from '../services/useMonitor';

export default function LoadBalancing({ token, onUnauthorized }) {
  const stations = useMonitor('/admin/stations', token, onUnauthorized);
  const data = useMonitor('/chargers', token, onUnauthorized);
  const chargers = data.data || [];
  const names = new Map(stations.data?.map(station => [station.id, station.name]));
  const powered = chargers.filter(charger => !charger.offline && Number.isFinite(charger.powerW));
  const total = powered.reduce((sum, charger) => sum + charger.powerW, 0);

  return <section className="space-y-5 p-4 md:p-8">
    <div><h1 className="text-3xl font-bold">Giám sát tải sạc</h1>
      <p className="mt-2 text-slate-600">Công suất đo tại các trụ đang gửi số liệu. Chế độ giám sát, chưa điều phối tải.</p></div>
    {(data.error || stations.error) && <p role="alert">{data.error || stations.error}</p>}
    <p className="rounded-xl bg-white p-4"><strong>{powered.length ? total.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' W' : 'Chưa có số đo công suất'}</strong>
      {data.data ? ` · ${powered.length}/${chargers.length} trụ có số đo` : ''}</p>
    {!data.data && !data.error && <p>Đang tải dữ liệu trụ…</p>}
    {data.data?.length === 0 && <p>Chưa có trụ sạc.</p>}
    {chargers.length > 0 && <div className="overflow-x-auto rounded-xl bg-white p-4">
      <table className="w-full whitespace-nowrap text-left">
        <thead><tr>{['Trạm', 'Trụ', 'Trạng thái', 'Điện áp', 'Dòng điện', 'Công suất', 'Cập nhật'].map(label =>
          <th className="p-2" scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{chargers.map(charger => <tr className="border-t border-slate-100" key={charger.id}>
          <td className="p-2">{charger.stationId ? <Link className="text-blue-700 underline" to={`/admin/stations/${encodeURIComponent(charger.stationId)}`}>
            {names.get(charger.stationId) || charger.stationId}</Link> : '—'}</td>
          <td className="p-2">{charger.code || charger.id}</td><td className="p-2">{charger.status}</td>
          <td className="p-2">{charger.voltage ?? '—'} V</td><td className="p-2">{charger.current ?? '—'} A</td>
          <td className="p-2">{charger.powerW ?? '—'} W</td><td className="p-2">{describeUpdate(charger.lastSeenAt)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
