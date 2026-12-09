import { BusyButton, LoadingStatus, Spinner } from '../components/Loading';
import { useConfirm } from '../components/ConfirmDialog';
// src/pages/StationManager.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Trash2, Edit } from 'lucide-react';
import { api } from '../services/api';
import { useMonitor } from '../services/useMonitor';

const StationManager = ({ token, onUnauthorized }) => {
  const ask = useConfirm();
  const [stationName, setStationName] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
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

  function selectStation(station) {
    setFormOpen(Boolean(station));
    setEditingId(station?.id ?? null);
    setStationName(station?.name ?? '');
    setLocation(station?.location ?? '');
    setPrice(station?.price_per_kwh ?? '');
    setLatitude(station?.latitude ?? '');
    setLongitude(station?.longitude ?? '');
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
    const body = { name: stationName, location, latitude: Number(latitude), longitude: Number(longitude), ...(price !== '' ? { price_per_kwh: Number(price) } : {}) };
    if (await save(path, { method: editingId ? 'PUT' : 'POST', body })) selectStation(null);
  }

  async function handleDelete(id) {
    if (await ask({ title: 'Xóa trạm sạc', confirmLabel: 'Xóa trạm', danger: true,
      description: `Xóa ${stations.find(station => station.id === id)?.name || id} khỏi danh mục. Trạm có dữ liệu liên kết có thể bị từ chối xóa.` })) {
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
        {/* Cột trái: Form thêm trạm */}
        {formOpen && <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">{editingId ? 'Sửa thông tin trạm' : 'Thêm trạm mới'}</h2>
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Tên Trạm</label>
              <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={stationName} onChange={(e) => setStationName(e.target.value)} required placeholder="VD: Trạm Sạc C1" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Vị trí lắp đặt</label>
              <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={location} onChange={(e) => setLocation(e.target.value)} required placeholder="Khu vực..." />
            </div>
            <label className="block">Vĩ độ
              <input type="number" step="any" min="-90" max="90" className="w-full rounded border p-2" value={latitude} onChange={e => setLatitude(e.target.value)} required />
            </label>
            <label className="block">Kinh độ
              <input type="number" step="any" min="-180" max="180" className="w-full rounded border p-2" value={longitude} onChange={e => setLongitude(e.target.value)} required />
            </label>
            <label className="block">Đơn giá (VND/kWh)
              <input type="number" min="1" step="1" className="w-full rounded border p-2" value={price} onChange={e => setPrice(e.target.value)} />
            </label>
            <BusyButton type="submit" disabled={Boolean(saving)} busy={Boolean(saving && saving.method !== 'DELETE')} busyLabel="Đang lưu trạm…" className="w-full rounded-lg bg-blue-600 py-3 font-bold text-white">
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
                <option value="Active">Đang hoạt động (Active)</option>
                <option value="Maintenance">Bảo trì</option>
                <option value="Overloaded">Quá tải (Overloaded)</option>
                <option value="Damaged">Đang lỗi (Damaged)</option>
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
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${station.status === 'Active' ? 'bg-green-100 text-green-700' :
                          station.status === 'Overloaded' ? 'bg-orange-100 text-orange-700' :
                            'bg-red-100 text-red-700'
                        }`}>
                        {station.status}
                      </span>
                      <p className="mt-1 text-xs text-gray-500">{station.deviceProtocol === 'v2' ? 'Phiên RFID qua backend' : 'Chưa bật phiên RFID'}</p>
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