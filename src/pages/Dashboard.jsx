import { MapPin, PlugZap, Zap, WifiOff, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useMonitor } from '../services/useMonitor';

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });

function energyUnit(totalKwh) {
  if (totalKwh >= 1 || !totalKwh) return { unit: 'kWh', factor: 1 };
  if (totalKwh >= 0.001) return { unit: 'Wh', factor: 1000 };
  if (totalKwh >= 0.000000001) return { unit: 'mWh', factor: 1000000 };
  return { unit: 'µWh', factor: 1000000000 };
}

export default function Dashboard({ token, onUnauthorized }) {
  const [days, setDays] = useState('7');
  const [stationId, setStationId] = useState('');
  const [chargerId, setChargerId] = useState('');
  const stations = useMonitor('/admin/stations', token, onUnauthorized);
  const chargers = useMonitor('/chargers', token, onUnauthorized);
  const scopedChargers = chargers.data?.filter(charger => charger.stationId === stationId) || [];
  const params = new URLSearchParams({ days });
  if (stationId) params.set('stationId', stationId);
  if (chargerId) params.set('chargerId', chargerId);
  const energy = useMonitor('/admin/energy-report?' + params, token, onUnauthorized, 0, 60000);
  const { unit, factor } = energyUnit(energy.data?.totalKWh);
  const dailyEnergy = energy.data?.series.map(day => ({ ...day, measured: day.kWh * factor }));
  const inventory = stations.data?.filter(station => String(station.name ?? '').trim() ||
    chargers.data?.some(charger => charger.stationId === station.id));
  const hiddenCount = (stations.data?.length || 0) - (inventory?.length || 0);
  const totals = [
    ['Trạm sạc', inventory?.length, MapPin],
    ['Trụ sạc', chargers.data?.length, PlugZap],
    ['Trụ đang sạc', chargers.data?.filter(charger => charger.status === 'charging').length, Zap],
    ['Trụ mất kết nối', chargers.data?.filter(charger => charger.status === 'offline').length, WifiOff],
  ];
  const stationStats = new Map((inventory || []).map(station => [station.id, {
    id: station.id, name: station.name, total: 0, available: 0, charging: 0, attention: 0,
  }]));
  for (const charger of chargers.data || []) {
    const row = stationStats.get(charger.stationId);
    if (!row) continue;
    row.total++;
    if (charger.status === 'available' && !charger.monitoringOnly) row.available++;
    if (charger.status === 'charging') row.charging++;
    if (['faulted', 'offline'].includes(charger.status)) row.attention++;
  }
  const stationRows = [...stationStats.values()].sort((a, b) => b.attention - a.attention);
  const selectStyle = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2';

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-5 text-white sm:p-7">
        <h1 className="text-3xl font-bold tracking-tight">Tổng quan vận hành</h1>
        <Link className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900" to="/admin/map">Xem bản đồ <ArrowUpRight size={16} /></Link>
      </div>
      {(stations.error || chargers.error) && <p role="alert">{stations.error || chargers.error}</p>}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {totals.map(([label, value, Icon]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
          <Icon size={20} aria-hidden="true" className="mb-3 text-teal-700" />
          <dt className="text-sm text-slate-600">{label}</dt><dd className="text-3xl font-bold">{value ?? '—'}</dd>
        </div>)}
      </dl>
      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold">Tình trạng từng trạm</h2>
        {!stations.data || !chargers.data ? <p>{stations.error || chargers.error ? 'Chưa tải được trạng thái.' : 'Đang tải trạng thái…'}</p>
          : stationRows.length === 0 ? <p>Chưa có trạm sạc.</p> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {stationRows.map(row => <article key={row.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <Link className="font-semibold text-slate-900 hover:underline" to={`/admin/stations/${encodeURIComponent(row.id)}`}>{row.name || row.id}</Link>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{row.total} trụ</span>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-600">
                {[['Sẵn sàng', row.available], ['Đang sạc', row.charging], ['Cần kiểm tra', row.attention]].map(([label, value]) =>
                  <div key={label} className="rounded-lg bg-slate-50 p-2"><dt>{label}</dt>
                    <dd className={`mt-1 text-lg font-semibold tabular-nums ${label === 'Cần kiểm tra' && value ? 'text-red-700' : 'text-slate-900'}`}>{value}</dd></div>)}
              </dl>
            </article>)}
          </div>}
        {hiddenCount > 0 && chargers.data && <Link className="text-sm text-slate-600 underline" to="/admin/stations">
          Xem {hiddenCount} bản ghi chưa có tên hoặc trụ trong danh mục
        </Link>}
      </section>
      <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold">Điện năng tiêu thụ</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Khoảng thời gian
            <select className={selectStyle} value={days} onChange={event => setDays(event.target.value)}>
              <option value="7">7 ngày gần nhất</option><option value="30">30 ngày gần nhất</option>
              <option value="90">90 ngày gần nhất</option>
            </select>
          </label>
          <label>Trạm sạc
            <select className={selectStyle} value={stationId} onChange={event => {
              setStationId(event.target.value);
              setChargerId('');
            }}>
              <option value="">Tất cả trạm</option>
              {stations.data?.map(station => <option key={station.id} value={station.id}>{station.name || station.id}</option>)}
            </select>
          </label>
          <label>Trụ sạc
            <select className={selectStyle} disabled={!stationId} value={chargerId} onChange={event => setChargerId(event.target.value)}>
              <option value="">Tất cả trụ</option>
              {scopedChargers.map(charger => <option key={charger.id} value={charger.id}>{charger.code || charger.id}</option>)}
            </select>
          </label>
        </div>
        <p className="text-sm text-slate-600">Tính theo ngày kết thúc phiên, giờ Việt Nam.</p>
        {energy.error && <p role="alert">{energy.error}</p>}
        {!energy.data && !energy.error && <p role="status">Đang tải điện năng…</p>}
        {energy.data && <>
          <p><strong>{number.format(energy.data.totalKWh * factor)} {unit}</strong> · {energy.data.sessionCount} phiên có số đo</p>
          {energy.data.sessionCount === 0 ? <p>Chưa có phiên kết thúc có số đo trong khoảng đã chọn.</p> :
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyEnergy}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={value => value.slice(5).split('-').reverse().join('/')} minTickGap={15} />
                  <YAxis width={76} unit={' ' + unit} tickFormatter={value => number.format(value)} />
                  <Tooltip formatter={value => [number.format(value) + ' ' + unit, 'Điện năng đo']} />
                  <Bar dataKey="measured" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>}
        </>}
      </section>
    </main>
  );
}
