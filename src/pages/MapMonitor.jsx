import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, ArrowUpRight, LocateFixed } from 'lucide-react';
import { useMonitor } from '../services/useMonitor';
import { Link } from 'react-router-dom';

const hues = { active: '#057f65', maintenance: '#926511', overloaded: '#a24014', damaged: '#bc3348', offline: '#516477' };
const labels = { active: 'Hoạt động', maintenance: 'Bảo trì', overloaded: 'Quá tải', damaged: 'Có lỗi', offline: 'Mất kết nối' };
const color = station => hues[String(station.status).toLowerCase()] || '#586a7e';
const label = station => labels[String(station.status).toLowerCase()] || 'Chưa xác định';
const icons = new Map(Object.values(hues).concat('#586a7e').map(hue => [hue, L.divIcon({
  className: 'ev-pin', html: `<span style="--pin-color:${hue}">ϟ</span>`,
  iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -17],
})]));

function coord(value, limit) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && Math.abs(numeric) <= limit ? numeric : null;
}

function Camera({ points, selected }) {
  const map = useMap();
  useEffect(() => {
    if (selected) map.setView(selected.split(',').map(Number), Math.max(map.getZoom(), 15));
    else if (points) map.fitBounds(points.split(';').map(point => point.split(',').map(Number)), { padding: [44, 44], maxZoom: 15 });
  }, [map, points, selected]);
  return null;
}

export default function MapMonitor({ token, onUnauthorized }) {
  const { data, error } = useMonitor('/admin/stations', token, onUnauthorized);
  const { data: chargers } = useMonitor('/chargers', token, onUnauthorized);
  const [tileUnavailable, setTileUnavailable] = useState(false);
  const hasTile = useRef(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const counts = new Map();
  for (const charger of chargers || []) counts.set(charger.stationId, (counts.get(charger.stationId) || 0) + 1);
  const stations = (data || []).map(station => {
    const lat = coord(station.latitude, 90);
    const lng = coord(station.longitude, 180);
    return { ...station, position: lat === null || lng === null ? null : [lat, lng] };
  });
  const matched = stations.filter(station => [station.name, station.location, station.id].some(value =>
    String(value ?? '').toLocaleLowerCase('vi-VN').includes(query.trim().toLocaleLowerCase('vi-VN'))));
  const mapped = matched.filter(station => station.position);
  const selected = mapped.find(station => station.id === selectedId);

  return <section className="mx-auto max-w-[1500px] space-y-5 p-4 sm:p-7 lg:p-8">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-3xl font-bold tracking-tight text-slate-950">Bản đồ trạm sạc</h1>
        <p className="mt-2 text-sm text-slate-600">{data ? `${mapped.length} trạm trên bản đồ · ${matched.length - mapped.length} trạm thiếu tọa độ` : 'Đang tải danh sách trạm…'}</p>
      </div>
      <Link to="/admin/stations" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800">Quản lý trạm <ArrowUpRight size={16} /></Link>
    </header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative isolate h-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:h-[640px]">
        <MapContainer center={[10.8, 106.68]} zoom={12} className="h-full w-full" scrollWheelZoom={false}>
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" eventHandlers={{
              tileerror: () => { if (!hasTile.current) setTileUnavailable(true); },
              tileload: () => { hasTile.current = true; setTileUnavailable(false); },
            }}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
          <Camera points={mapped.map(station => station.position.join(',')).join(';')} selected={selected?.position.join(',')} />
          {mapped.map(station => <Marker key={station.id} position={station.position} title={station.name || station.id}
            icon={icons.get(color(station))} eventHandlers={{ click: () => setSelectedId(station.id) }}>
            <Popup autoPan={false}><div className="min-w-40 space-y-2">
              <div className="text-base font-bold">{station.name || station.id}</div>
              <div>{station.location || 'Chưa có địa chỉ'}</div>
              <div>{label(station)}{chargers && ` · ${counts.get(station.id) || 0} trụ`}</div>
              <Link to={`/admin/stations/${encodeURIComponent(station.id)}`}>Mở chi tiết trạm</Link>
            </div></Popup>
          </Marker>)}
        </MapContainer>
        {tileUnavailable && <p role="status" className="pointer-events-none absolute inset-x-3 bottom-7 z-[500] rounded-lg bg-white/95 p-2 text-sm text-slate-800">
          Chưa tải được bản đồ nền. Bạn vẫn có thể tìm trạm và mở chi tiết từ danh sách.
        </p>}
        <button type="button" onClick={() => setSelectedId(null)} className="absolute right-3 top-3 z-[500] inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow">
          <LocateFixed size={16} /> Xem toàn vùng
        </button>
      </div>
      <aside className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
        <label className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 text-slate-600">
          <Search size={16} /><input aria-label="Tìm trạm trên bản đồ" placeholder="Tên trạm hoặc địa chỉ" value={query}
            className="min-w-0 flex-1 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            onChange={event => { setQuery(event.target.value); setSelectedId(null); }} />
        </label>
        <ul className="mt-3 max-h-[550px] space-y-2 overflow-y-auto">
          {matched.map(station => <li key={station.id} className={`rounded-xl border p-3 ${selectedId === station.id ? 'border-teal-600 bg-teal-50' : 'border-slate-200'}`}>
            <div className="flex items-start gap-2">
              <MapPin size={17} style={{ color: color(station) }} className="mt-0.5 shrink-0" />
              <div className="min-w-0"><p className="break-words font-semibold text-slate-900">{station.name || station.id}</p>
                <p className="break-words text-sm text-slate-600">{station.location || 'Chưa có địa chỉ'}</p></div>
            </div>
            <p className="my-2 text-xs text-slate-600">{label(station)}{chargers && ` · ${counts.get(station.id) || 0} trụ`}</p>
            <div className="flex flex-wrap gap-3 text-sm font-medium">
              {station.position ? <button type="button" className="text-teal-800 underline" onClick={() => setSelectedId(station.id)}>Định vị</button>
                : <span className="text-slate-500">Thiếu tọa độ</span>}
              <Link className="text-blue-700 underline" to={`/admin/stations/${encodeURIComponent(station.id)}`}>Chi tiết</Link>
            </div>
          </li>)}
        </ul>
        {data && !matched.length && <p className="mt-3 text-sm text-slate-600">Không tìm thấy trạm.</p>}
      </aside>
    </div>
  </section>;
}
