import React, { useState, useEffect } from 'react';
import { Zap, AlertTriangle, ShieldCheck, Settings2 } from 'lucide-react';

const LoadBalancing = () => {
  const [maxGridCurrent, setMaxGridCurrent] = useState(40); // Tối đa 40A
  const [currentTotalLoad, setCurrentTotalLoad] = useState(32.5); // Đang dùng 32.5A
  const [isDLBEnabled, setIsDLBEnabled] = useState(true);

  // Giả lập danh sách các trạm đang sạc
  const [activeStations, setActiveStations] = useState([
    { id: 'ST-01', name: 'Trạm A1', actualCurrent: 15.2, allowedCurrent: 16, priority: 'Cao' },
    { id: 'ST-02', name: 'Trạm A2', actualCurrent: 10.1, allowedCurrent: 16, priority: 'Bình thường' },
    { id: 'ST-03', name: 'Trạm B1', actualCurrent: 7.2, allowedCurrent: 16, priority: 'Bình thường' },
  ]);

  const loadPercentage = (currentTotalLoad / maxGridCurrent) * 100;

  const handleSaveConfig = (e) => {
    e.preventDefault();
    // TODO: Cập nhật biến maxGridCurrent và trạng thái DLB lên Firebase
    alert(`Đã cập nhật cấu hình: Giới hạn tổng ${maxGridCurrent}A.`);
  };

  const handleTriggerDLB = () => {
    // Thuật toán chia đều dòng điện cơ bản (Có thể viết trên Cloud Functions)
    const newAllowed = (maxGridCurrent / activeStations.length).toFixed(1);
    const updatedStations = activeStations.map(st => ({ ...st, allowedCurrent: newAllowed }));
    setActiveStations(updatedStations);
    alert(`Đã ép dòng điện mỗi trạm xuống ${newAllowed}A để chống sập nguồn!`);
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Quản Lý Cân Bằng Tải (DLB)</h1>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-8">
        {/* Cấu hình Lưới điện */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center border-b pb-3">
            <Settings2 className="mr-2 text-blue-500" size={22} /> Cấu hình Lưới Điện
          </h2>
          <form onSubmit={handleSaveConfig}>
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Giới hạn dòng tổng (Ampe)</label>
              <div className="relative">
                <input
                  type="number"
                  className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-lg font-bold text-gray-800"
                  value={maxGridCurrent}
                  onChange={(e) => setMaxGridCurrent(e.target.value)}
                />
                <span className="absolute right-4 top-3.5 text-gray-500 font-semibold">A</span>
              </div>
            </div>

            <div className="mb-8 flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div>
                <p className="text-sm font-bold text-gray-800">Bật DLB Tự Động</p>
                <p className="text-xs text-gray-500">Tự động chia nhỏ dòng khi sắp quá tải.</p>
              </div>
              <div className="relative cursor-pointer" onClick={() => setIsDLBEnabled(!isDLBEnabled)}>
                <div className={`block w-12 h-6 rounded-full transition-colors ${isDLBEnabled ? 'bg-blue-500' : 'bg-gray-300'}`}></div>
                <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isDLBEnabled ? 'transform translate-x-6' : ''}`}></div>
              </div>
            </div>

            <button type="submit" className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black transition">
              Lưu Cấu Hình
            </button>
          </form>
        </div>

        {/* Màn hình giám sát tổng */}
        <div className="xl:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="flex justify-between items-end mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Tải Toàn Hệ Thống Hiện Tại</h2>
              <p className="text-sm text-gray-500">Theo dõi tổng dòng điện đi qua Aptomat tổng</p>
            </div>
            <div className="text-right">
              <h3 className={`text-4xl font-black ${loadPercentage > 90 ? 'text-red-600' : loadPercentage > 75 ? 'text-orange-500' : 'text-green-500'}`}>
                {currentTotalLoad} <span className="text-xl text-gray-500">/ {maxGridCurrent} A</span>
              </h3>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-6 mb-2 overflow-hidden">
            <div className={`h-6 rounded-full transition-all duration-500 ${loadPercentage > 90 ? 'bg-red-500' : loadPercentage > 75 ? 'bg-orange-500' : 'bg-green-500'}`} style={{ width: `${loadPercentage}%` }}></div>
          </div>

          <div className="flex justify-between text-xs font-bold text-gray-500 mt-2">
            <span>0%</span>
            <span>50%</span>
            <span>100% (Quá Tải)</span>
          </div>

          <div className="mt-8 p-4 bg-orange-50 border border-orange-100 rounded-lg flex items-start">
            <AlertTriangle className="text-orange-500 mr-3 mt-0.5" size={20} />
            <div>
              <p className="text-sm font-bold text-orange-800">Mô phỏng xử lý (Dành cho đồ án)</p>
              <p className="text-xs text-orange-700 mt-1">Bấm nút bên dưới để ép Server ghi đè biến `allowedCurrent` trên Firebase, buộc các mạch phần cứng phải điều tiết lại dòng sạc.</p>
              <button onClick={handleTriggerDLB} className="mt-3 bg-orange-500 text-white px-4 py-2 rounded font-bold text-sm hover:bg-orange-600 transition">
                Chạy thuật toán DLB thủ công
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bảng phân bổ dòng điện */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center">
          <ShieldCheck className="text-green-500 mr-2" size={22} />
          <h2 className="text-xl font-bold text-gray-800">Phân Bổ Dòng Điện Từng Trạm</h2>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm uppercase">
              <th className="p-4 font-semibold">Mã Trạm</th>
              <th className="p-4 font-semibold">Tên Trạm</th>
              <th className="p-4 font-semibold">Độ Ưu Tiên</th>
              <th className="p-4 font-semibold text-blue-600">Giới Hạn Cho Phép (A)</th>
              <th className="p-4 font-semibold text-green-600">Dòng Tiêu Thụ Thực Tế (A)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {activeStations.map((station, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="p-4 font-medium text-gray-800">{station.id}</td>
                <td className="p-4 font-bold text-gray-600">{station.name}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${station.priority === 'Cao' ? 'bg-purple-100 text-purple-700' : 'bg-gray-200 text-gray-700'}`}>
                    {station.priority}
                  </span>
                </td>
                <td className="p-4 font-black text-blue-600 text-lg">{station.allowedCurrent} A</td>
                <td className="p-4 font-black text-green-600 text-lg">{station.actualCurrent} A</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LoadBalancing;