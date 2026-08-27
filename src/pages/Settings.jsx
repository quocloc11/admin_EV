import React, { useState } from 'react';
import { Save, Server, Shield, Zap, Clock } from 'lucide-react';

const Settings = () => {
  const [normalPrice, setNormalPrice] = useState('3200');
  const [peakPrice, setPeakPrice] = useState('4500');
  const [peakStart, setPeakStart] = useState('09:30');
  const [peakEnd, setPeakEnd] = useState('11:30');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    alert('Đã cập nhật bảng giá điện TOU (Time-of-Use) xuống các trạm!');
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Cấu Hình Hệ Thống</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cấu hình giá điện TOU */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center border-b pb-3">
            <Clock className="mr-2 text-blue-500" size={22} /> Cấu hình giá điện (Time-of-Use)
          </h2>

          <form onSubmit={handleSaveSettings}>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Giá bình thường (VNĐ/kWh)</label>
                <input type="number" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800" value={normalPrice} onChange={(e) => setNormalPrice(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-red-600 mb-1">Giá cao điểm (VNĐ/kWh)</label>
                <input type="number" className="w-full p-3 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none font-bold text-red-600" value={peakPrice} onChange={(e) => setPeakPrice(e.target.value)} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Bắt đầu giờ cao điểm</label>
                <input type="time" className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none font-bold" value={peakStart} onChange={(e) => setPeakStart(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Kết thúc giờ cao điểm</label>
                <input type="time" className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none font-bold" value={peakEnd} onChange={(e) => setPeakEnd(e.target.value)} required />
              </div>
            </div>

            <div className="mb-8">
              <label className="flex items-center cursor-pointer">
                <div className="relative">
                  <input type="checkbox" className="sr-only" checked={maintenanceMode} onChange={() => setMaintenanceMode(!maintenanceMode)} />
                  <div className={`block w-14 h-8 rounded-full transition-colors ${maintenanceMode ? 'bg-red-500' : 'bg-gray-300'}`}></div>
                  <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${maintenanceMode ? 'transform translate-x-6' : ''}`}></div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-semibold text-gray-800">Bảo trì toàn hệ thống</p>
                  <p className="text-xs text-gray-500">Tạm ngưng nhận thẻ RFID ở tất cả các trạm.</p>
                </div>
              </label>
            </div>

            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg flex justify-center items-center hover:bg-blue-700 transition">
              <Save size={20} className="mr-2" /> Cập nhật bảng giá
            </button>
          </form>
        </div>

        {/* Thông tin Server */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center border-b pb-3">
            <Server className="mr-2 text-gray-500" size={22} /> Trạng Thái Máy Chủ
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2">
              <span className="text-sm font-semibold text-gray-600">Database</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div> Firebase Firestore
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-sm font-semibold text-gray-600">Mã hóa dữ liệu</span>
              <span className="flex items-center text-sm font-bold text-blue-600"><Shield size={16} className="mr-1" /> Kích hoạt</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;