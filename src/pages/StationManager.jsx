import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import ChargerInstallationRequests from '../components/ChargerInstallationRequests';
import { BusyButton, LoadingStatus, Spinner } from '../components/Loading';
import { useConfirm } from '../components/useConfirm';
// src/pages/StationManager.jsx
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Trash2, Edit } from 'lucide-react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';

function StationPin({ position, onPick }) {
  useMapEvents({ click: event => onPick({ latitude: event.latlng.lat, longitude: event.latlng.lng }) });
  return position ? <CircleMarker center={[position.latitude, position.longitude]} radius={8} /> : null;
}

const StationManager = ({ token, onUnauthorized }) => {
  const ask = useConfirm();
  const [stationName, setStationName] = useState('');
  const [location, setLocation] = useState('');
  const [addressResult, setAddressResult] = useState(null);
  const [chosenAddress, setChosenAddress] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [lookingUpAddress, setLookingUpAddress] = useState(false);
  const addressSearch = useRef(null);
  const [price, setPrice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [revision, setRevision] = useState(0);
  const [mutationError, setMutationError] = useState('');
  const [saving, setSaving] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const { data, error } = useMonitor('/admin/stations', token, onUnauthorized, revision);
  const stations = data || [];
  const chargerInventory = useMonitor('/chargers', token, onUnauthorized, revision);
  const chargerCounts = new Map();
  for (const charger of chargerInventory.data || []) {
    chargerCounts.set(charger.stationId, (chargerCounts.get(charger.stationId) || 0) + 1);
  }

  function resetAddressSearch() {
    addressSearch.current?.abort();
    addressSearch.current = null;
    setAddressResult(null);
    setChosenAddress(null);
    setMapCenter(null);
    setLookingUpAddress(false);
  }

  function selectStation(station) {
    resetAddressSearch();
    setFormOpen(Boolean(station));
    setEditingId(station?.id ?? null);
    setStationName(station?.name ?? '');
    setLocation(station?.location ?? '');
    setPrice(station?.price_per_kwh ?? '');
  }

  async function findAddresses() {
    if (location.trim().length < 3 || addressSearch.current) return;
    const controller = new AbortController();
    addressSearch.current = controller;
    setLookingUpAddress(true);
    setAddressResult(null);
    setMutationError('');
    try {
      const { data } = await api('/admin/stations/address-search?' + new URLSearchParams({ q: location.trim() }), {
        token, signal: controller.signal,
      });
      if (!controller.signal.aborted) setAddressResult({ matches: data });
    } catch (error) {
      if (controller.signal.aborted) return;
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setAddressResult({ error: error.message });
    } finally {
      if (addressSearch.current === controller) {
        addressSearch.current = null;
        setLookingUpAddress(false);
      }
    }
  }

  async function save(path, options, stationId) {
    if (saving) return false;
    setSaving({ method: options.method, stationId });
    setMutationError('');
    try {
      await api(path, { ...options, token });
      setRevision(value => value + 1);
      return true;
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setMutationError(error.message);
      return false;
    } finally {
      setSaving(null);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    const path = editingId ? `/admin/stations/${encodeURIComponent(editingId)}` : '/admin/stations';
    if (lookingUpAddress || (mapCenter && !chosenAddress)) return;
    const body = { name: stationName, location, ...(chosenAddress ? {
      latitude: chosenAddress.latitude, longitude: chosenAddress.longitude,
    } : {}), ...(price !== '' ? { price_per_kwh: Number(price) } : {}) };
    if (await save(path, { method: editingId ? 'PUT' : 'POST', body })) selectStation(null);
  }

  async function handleDelete(id) {
    if (await ask({ title: 'Xóa trạm sạc', confirmLabel: 'Xóa trạm', danger: true,
      description: `Xóa ${stations.find(station => station.id === id)?.name || id} khỏi danh mục. Chỉ xóa được trạm chưa gắn thiết bị, chưa có trụ và chưa có lịch sử sạc.` })) {
      const deleted = await save(`/admin/stations/${encodeURIComponent(id)}`, { method: 'DELETE' }, id);
      if (deleted && editingId === id) selectStation(null);
    }
  }

  const filteredStations = stations.filter(station => {
    const term = searchTerm.toLowerCase();
    const matchSearch = [station.name, station.location].some(value => String(value ?? '').toLowerCase().includes(term));
    return matchSearch && (statusFilter === 'All' || station.status === statusFilter);
  });

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">Quản lý trạm sạc</h1>
        <button type="button" className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
          onClick={() => { selectStation(null); setFormOpen(true); }}>Thêm trạm</button>
      </header>

      {(error || mutationError) && <p role="alert" className="mb-4 text-red-700">{mutationError || error}</p>}
      <div className="space-y-4">
        <ChargerInstallationRequests stations={stations} token={token} onUnauthorized={onUnauthorized}
          onDecision={() => setRevision(value => value + 1)} />
        {/* Cột trái: Form thêm trạm */}
        {formOpen && <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">{editingId ? 'Sửa thông tin trạm' : 'Thêm trạm mới'}</h2>
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Tên Trạm</label>
              <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={stationName} onChange={(e) => setStationName(e.target.value)} required placeholder="VD: Trạm Sạc C1" />
            </div>
            <div>
              <label htmlFor="station-address" className="block text-sm font-semibold text-gray-700 mb-1">Địa chỉ lắp đặt</label>
              <div className="flex gap-2">
                <input id="station-address" type="text" className="min-w-0 flex-1 rounded-lg border border-gray-300 p-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  value={location} onChange={event => { resetAddressSearch(); setLocation(event.target.value); }}
                  onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (!saving) void findAddresses(); } }}
                  required placeholder="Tên đường, địa điểm hoặc số nhà" maxLength={300} />
                <BusyButton type="button" busy={lookingUpAddress} busyLabel="Đang tìm…" disabled={Boolean(saving) || location.trim().length < 3}
                  className="shrink-0 rounded-lg border border-slate-300 px-3 text-sm font-semibold disabled:opacity-50"
                  onClick={findAddresses}>Tìm địa chỉ</BusyButton>
              </div>
              {addressResult?.error && <p role="alert" className="mt-2 text-sm text-red-700">{addressResult.error}</p>}
              {addressResult?.matches?.length === 0 && <p role="status" className="mt-2 text-sm text-slate-700">Chưa có kết quả. Thử tên đường hoặc địa điểm kèm tỉnh/thành phố.</p>}
              {addressResult?.matches?.length > 0 && <ul aria-label="Địa chỉ gợi ý" className="mt-2 divide-y rounded-lg border border-slate-200">
                {addressResult.matches.map((match, index) => <li key={index}>
                  <button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50"
                    onClick={() => {
                      if (match.approximate) {
                        setChosenAddress(null);
                        setMapCenter([match.latitude, match.longitude]);
                      } else {
                        setLocation(match.label);
                        setChosenAddress(match);
                      }
                      setAddressResult(null);
                    }}>{match.approximate ? 'Khu vực gần đúng · ' : ''}{match.label}</button>
                </li>)}
              </ul>}
              {chosenAddress && <p className="mt-2 text-sm text-teal-800">
                Đã chọn vị trí.{' '}
                <a className="underline" target="_blank" rel="noreferrer"
                  href={`https://www.openstreetmap.org/?mlat=${chosenAddress.latitude}&mlon=${chosenAddress.longitude}#map=17/${chosenAddress.latitude}/${chosenAddress.longitude}`}>Kiểm tra trên bản đồ</a>
              </p>}
              <button type="button" className="mt-2 text-sm font-semibold text-blue-700 underline"
                onClick={() => setMapCenter(mapCenter ? null : chosenAddress
                  ? [chosenAddress.latitude, chosenAddress.longitude] : [10.8231, 106.6297])}>
                {mapCenter ? 'Đóng bản đồ' : 'Chọn vị trí trên bản đồ'}
              </button>
              {mapCenter && <div className="mt-2 space-y-2">
                <p className="text-sm text-slate-600">Chạm vào đúng vị trí lắp đặt để lưu tọa độ.</p>
                <MapContainer center={mapCenter} zoom={16} className="isolate h-56 rounded-lg">
                  <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
                  <StationPin position={chosenAddress} onPick={setChosenAddress} />
                </MapContainer>
              </div>}
              <p className="mt-1 text-xs text-slate-600">Tìm rồi chọn địa chỉ đúng trong danh sách. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap</a></p>
            </div>
            <label className="block">Đơn giá (VND/kWh)
              <input type="number" min="1" step="1" className="w-full rounded border p-2" value={price} onChange={e => setPrice(e.target.value)} />
            </label>
            <BusyButton type="submit" disabled={Boolean(saving) || lookingUpAddress || Boolean(mapCenter && !chosenAddress) || Boolean(addressResult?.matches?.length)} busy={Boolean(saving && saving.method !== 'DELETE')} busyLabel="Đang lưu trạm…" className="w-full rounded-lg bg-blue-600 py-3 font-bold text-white">
              {editingId ? 'Lưu thông tin' : 'Tạo trạm'}
            </BusyButton>
            <button type="button" onClick={() => selectStation(null)} className="rounded-lg border border-slate-200 px-4 py-2">Hủy</button>
          </form>
        </div>}

        {/* Cột phải: Bảng danh sách trạm */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">

          {/* Khu vực Tìm kiếm & Lọc */}
          <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
              <input
                type="text"
                aria-label="Tìm trạm"
                placeholder="Tìm theo tên hoặc địa chỉ trạm"
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center w-full sm:w-auto">
              <Filter className="text-gray-400 mr-2" size={18} />
              <select aria-label="Lọc trạng thái trạm"
                className="border border-gray-200 rounded-lg p-2 outline-none focus:border-blue-500 text-sm font-medium text-gray-600"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">Tất cả trạng thái</option>
                <option value="Active">Active</option>
                <option value="Maintenance">Bảo trì</option>
                <option value="Overloaded">Quá tải</option>
                <option value="Damaged">Đang lỗi</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-[760px] w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm uppercase">
                  <th className="p-4 font-semibold">Tên trạm</th>
                  <th className="p-4 font-semibold">Vị trí</th>
                  <th className="p-4 font-semibold">Số trụ</th>
                  <th className="p-4 font-semibold">Đơn giá</th>
                  <th className="p-4 font-semibold">Trạng thái</th>
                  <th className="p-4 font-semibold text-center">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStations.length > 0 ? filteredStations.map((station) => (
                  <tr key={station.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 font-medium text-gray-800">{station.name || station.id}
                      {!station.name && <p className="text-xs font-normal text-slate-500">Chưa có tên trạm</p>}</td>
                    <td className="p-4 text-gray-600">{station.location || '—'}</td>
                    <td className="p-4 text-gray-500 text-sm font-mono">{chargerInventory.data ? chargerCounts.get(station.id) || 0 : '—'}</td>
                    <td className="p-4 whitespace-nowrap text-sm tabular-nums">{Number.isFinite(station.price_per_kwh)
                      ? station.price_per_kwh.toLocaleString('vi-VN') + ' ₫/kWh' : 'Chưa cấu hình'}</td>
                    <td className="p-4">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${station.status === 'Active' ? 'bg-green-100 text-green-700' :
                          station.status === 'Overloaded' ? 'bg-orange-100 text-orange-700' :
                            'bg-red-100 text-red-700'
                        }`}>
                        {({ Active: 'Active', Maintenance: 'Bảo trì', Overloaded: 'Quá tải', Damaged: 'Đang lỗi' })[station.status] || 'Chưa rõ'}
                      </span>
                    </td>
                    <td className="p-4"><div className="flex items-center justify-center gap-2 whitespace-nowrap">
                      <Link to={`/admin/stations/${encodeURIComponent(station.id)}`} className="text-blue-600 hover:text-blue-800 text-sm font-bold bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg transition-colors">
                        Quản lý trụ
                      </Link>
                      <button aria-label="Sửa trạm" disabled={Boolean(saving)} onClick={() => selectStation(station)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition">
                        <Edit size={18} />
                      </button>
                      <button aria-label={saving?.stationId === station.id ? "Đang xóa trạm…" : "Xóa trạm"} aria-busy={saving?.stationId === station.id || undefined} disabled={Boolean(saving)} onClick={() => handleDelete(station.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                        {saving?.stationId === station.id ? <Spinner size={18} /> : <Trash2 size={18} />}
                      </button></div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-gray-500">{!data && !error ? <LoadingStatus className="justify-center">Đang tải trạm…</LoadingStatus> : 'Không tìm thấy trạm phù hợp.'}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StationManager;