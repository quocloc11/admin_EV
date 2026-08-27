// src/pages/StationManager.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Trash2, Edit } from 'lucide-react';

const StationManager = () => {
  const [stationName, setStationName] = useState('');
  const [location, setLocation] = useState('');
  const [hardwareId, setHardwareId] = useState('');

  // State cho Tìm kiếm và Lọc
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [stations, setStations] = useState([
    { id: 1, name: 'Trạm A1 - IUH', location: 'Nhà xe khu V', hardwareId: 'ESP32_001', status: 'Active' },
    { id: 2, name: 'Trạm A2 - IUH', location: 'Nhà xe khu V', hardwareId: 'ESP32_002', status: 'Overloaded' },
    { id: 3, name: 'Trạm B1 - IUH', location: 'Cổng chính', hardwareId: 'ESP8266_003', status: 'Damaged' },
  ]);

  const handleAddStation = (e) => {
    e.preventDefault();
    const newStation = {
      id: Date.now(),
      name: stationName,
      location: location,
      hardwareId: hardwareId,
      status: 'Active'
    };
    setStations([...stations, newStation]);
    alert("Đã thêm trạm sạc thành công!");
    setStationName(''); setLocation(''); setHardwareId('');
  };

  const handleDelete = (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa trạm sạc này khỏi hệ thống?")) {
      setStations(stations.filter(station => station.id !== id));
    }
  };

  // Logic Lọc và Tìm kiếm dữ liệu
  const filteredStations = stations.filter(station => {
    const matchSearch = station.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      station.hardwareId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'All' || station.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Quản Lý Trạm Sạc</h1>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Cột trái: Form thêm trạm */}
        <div className="bg-white p-6 rounded-xl shadow-sm h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Thêm Trạm Mới</h2>
          <form onSubmit={handleAddStation} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Tên Trạm</label>
              <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={stationName} onChange={(e) => setStationName(e.target.value)} required placeholder="VD: Trạm Sạc C1" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Vị trí lắp đặt</label>
              <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={location} onChange={(e) => setLocation(e.target.value)} required placeholder="Khu vực..." />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Hardware ID (Mạch điều khiển)</label>
              <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={hardwareId} onChange={(e) => setHardwareId(e.target.value)} required placeholder="MAC / ID Thiết bị" />
            </div>
            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition">
              + Tạo Trạm Cứng
            </button>
          </form>
        </div>

        {/* Cột phải: Bảng danh sách trạm */}
        <div className="xl:col-span-2 bg-white rounded-xl shadow-sm overflow-hidden">

          {/* Khu vực Tìm kiếm & Lọc */}
          <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Tìm tên trạm, Hardware ID..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center w-full sm:w-auto">
              <Filter className="text-gray-400 mr-2" size={18} />
              <select
                className="border border-gray-200 rounded-lg p-2 outline-none focus:border-blue-500 text-sm font-medium text-gray-600"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">Tất cả trạng thái</option>
                <option value="Active">Đang hoạt động (Active)</option>
                <option value="Overloaded">Quá tải (Overloaded)</option>
                <option value="Damaged">Đang lỗi (Damaged)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm uppercase">
                  <th className="p-4 font-semibold">Tên Trạm</th>
                  <th className="p-4 font-semibold">Vị trí</th>
                  <th className="p-4 font-semibold">Hardware ID</th>
                  <th className="p-4 font-semibold">Trạng Thái</th>
                  <th className="p-4 font-semibold text-center">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStations.length > 0 ? filteredStations.map((station) => (
                  <tr key={station.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 font-medium text-gray-800">{station.name}</td>
                    <td className="p-4 text-gray-600">{station.location}</td>
                    <td className="p-4 text-gray-500 text-sm font-mono">{station.hardwareId}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${station.status === 'Active' ? 'bg-green-100 text-green-700' :
                          station.status === 'Overloaded' ? 'bg-orange-100 text-orange-700' :
                            'bg-red-100 text-red-700'
                        }`}>
                        {station.status}
                      </span>
                    </td>
                    <td className="p-4 flex items-center justify-center space-x-2">
                      <Link to={`/stations/${station.id}`} className="text-blue-600 hover:text-blue-800 text-sm font-bold bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-lg transition-colors">
                        Live
                      </Link>
                      <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition">
                        <Edit size={18} />
                      </button>
                      <button onClick={() => handleDelete(station.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-500">Không tìm thấy trạm sạc nào phù hợp.</td>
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