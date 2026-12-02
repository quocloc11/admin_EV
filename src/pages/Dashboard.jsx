// src/pages/Dashboard.jsx
import { describeUpdate, useMonitor } from '../services/useMonitor';
import { Activity, AlertTriangle, BatteryCharging, BatteryWarning, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = ({ token, onUnauthorized }) => {
  const { data, error } = useMonitor('/admin/stations', token, onUnauthorized);
  const count = (...statuses) => data?.filter(station => statuses.includes(String(station.status).toLowerCase())).length ?? '—';
  const stats = { total: data?.length ?? '—', active: count('charging'), damaged: count('damaged'), overloaded: count('overloaded') };
  const latest = data?.map(station => station.updatedAt).filter(Boolean).sort().at(-1);

  // Dữ liệu biểu đồ điện năng tiêu thụ giả lập
  const powerData = [
    { name: 'Thứ 2', kWh: 120 }, { name: 'Thứ 3', kWh: 180 }, { name: 'Thứ 4', kWh: 150 },
    { name: 'Thứ 5', kWh: 210 }, { name: 'Thứ 6', kWh: 190 }, { name: 'Thứ 7', kWh: 250 }, { name: 'CN', kWh: 300 },
  ];

  // Lịch sử giao dịch giả lập
  const recentLogs = [
    { id: '#TRX001', user: 'RFID_A4B2', station: 'Trạm A1', time: '10:25 26/08', power: '15.2 kWh', status: 'Hoàn thành' },
    { id: '#TRX002', user: 'RFID_C9F1', station: 'Trạm B2', time: '10:15 26/08', power: '8.4 kWh', status: 'Đang sạc' },
    { id: '#TRX003', user: 'RFID_88D3', station: 'Trạm A2', time: '09:40 26/08', power: '0 kWh', status: 'Lỗi rơ-le ngắt' },
    { id: '#TRX004', user: 'RFID_11A5', station: 'Trạm C1', time: '08:10 26/08', power: '22.5 kWh', status: 'Hoàn thành' },
  ];

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Bảng Điều Khiển Hệ Thống</h1>
        <div className="bg-white px-4 py-2 rounded-lg shadow-sm text-sm font-medium text-gray-500">
          {describeUpdate(latest)}
        </div>
      </div>

      {error && <p role="alert">{error}</p>}
      {/* 4 Cards Tổng Quan */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-blue-500 flex justify-between items-center hover:shadow-md transition">
          <div><p className="text-gray-500 text-sm font-semibold mb-1">TỔNG TRẠM SẠC</p><h3 className="text-3xl font-black text-gray-800">{stats.total}</h3></div>
          <div className="bg-blue-50 p-4 rounded-xl"><Activity className="text-blue-600" size={28} /></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-red-500 flex justify-between items-center hover:shadow-md transition">
          <div><p className="text-gray-500 text-sm font-semibold mb-1">LỖI PHẦN CỨNG</p><h3 className="text-3xl font-black text-red-600">{stats.damaged}</h3></div>
          <div className="bg-red-50 p-4 rounded-xl"><AlertTriangle className="text-red-600" size={28} /></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-orange-500 flex justify-between items-center hover:shadow-md transition">
          <div><p className="text-gray-500 text-sm font-semibold mb-1">CẢNH BÁO QUÁ TẢI</p><h3 className="text-3xl font-black text-orange-600">{stats.overloaded}</h3></div>
          <div className="bg-orange-50 p-4 rounded-xl"><BatteryWarning className="text-orange-600" size={28} /></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-green-500 flex justify-between items-center hover:shadow-md transition">
          <div><p className="text-gray-500 text-sm font-semibold mb-1">TRẠM ĐANG SẠC</p><h3 className="text-3xl font-black text-green-600">{stats.active}</h3></div>
          <div className="bg-green-50 p-4 rounded-xl"><BatteryCharging className="text-green-600" size={28} /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Biểu đồ tiêu thụ điện (Bên trái, chiếm 2 phần) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm">
          <h2 className="text-lg font-bold text-gray-800 mb-6">Điện năng tiêu thụ 7 ngày qua (dữ liệu mẫu)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={powerData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280' }} />
                <Tooltip cursor={{ fill: '#f3f4f6' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="kWh" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lịch sử giao dịch mới nhất (Bên phải, chiếm 1 phần) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm">
          <h2 className="text-lg font-bold text-gray-800 mb-6">Giao dịch gần đây (dữ liệu mẫu)</h2>
          <div className="space-y-5">
            {recentLogs.map((log, index) => (
              <div key={index} className="flex items-start pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                <div className={`p-2 rounded-full mr-4 ${log.status === 'Hoàn thành' ? 'bg-green-100 text-green-600' : log.status === 'Đang sạc' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'}`}>
                  {log.status === 'Lỗi rơ-le ngắt' ? <AlertTriangle size={18} /> : log.status === 'Đang sạc' ? <BatteryCharging size={18} /> : <CheckCircle size={18} />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-sm text-gray-800">{log.station}</span>
                    <span className="text-xs font-semibold text-gray-500">{log.power}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">Mã thẻ: {log.user}</span>
                    <span className="text-[11px] text-gray-400">{log.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-6 py-2.5 text-sm font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition">
            Xem tất cả nhật ký
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;