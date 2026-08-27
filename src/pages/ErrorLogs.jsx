import React from 'react';
import { AlertOctagon, Flame, WifiOff, Zap } from 'lucide-react';

const ErrorLogs = () => {
  const errorLogs = [
    { id: 1, time: '10:30 26/08/2026', station: 'Trạm B1 - Khu V', hwId: 'ESP8266_003', type: 'overheat', msg: 'Quá nhiệt 65°C', action: 'Đã ngắt rơ-le an toàn' },
    { id: 2, time: '09:15 26/08/2026', station: 'Trạm A2 - Cổng chính', hwId: 'ESP32_002', type: 'overcurrent', msg: 'Dòng điện vượt 16A', action: 'Gửi cảnh báo Admin' },
    { id: 3, time: '08:00 26/08/2026', station: 'Trạm C1 - Tòa nhà X', hwId: 'ESP32_005', type: 'disconnect', msg: 'Mất kết nối WiFi', action: 'Chờ kết nối lại (Timeout)' },
  ];

  const getIcon = (type) => {
    if (type === 'overheat') return <Flame className="text-red-500" size={20} />;
    if (type === 'overcurrent') return <Zap className="text-orange-500" size={20} />;
    if (type === 'disconnect') return <WifiOff className="text-gray-500" size={20} />;
    return <AlertOctagon className="text-blue-500" size={20} />;
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Nhật Ký Cảnh Báo Thiết Bị</h1>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-red-50 text-red-800 text-sm uppercase tracking-wider border-b border-red-100">
              <th className="p-4 font-bold">Thời gian</th>
              <th className="p-4 font-bold">Trạm / Hardware ID</th>
              <th className="p-4 font-bold">Lỗi phần cứng</th>
              <th className="p-4 font-bold">Hệ thống xử lý</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {errorLogs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50 transition">
                <td className="p-4 text-sm font-medium text-gray-600">{log.time}</td>
                <td className="p-4">
                  <p className="font-bold text-gray-800">{log.station}</p>
                  <p className="text-xs text-gray-500 font-mono">{log.hwId}</p>
                </td>
                <td className="p-4">
                  <div className="flex items-center space-x-2 font-bold text-gray-800">
                    {getIcon(log.type)}
                    <span>{log.msg}</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${log.type === 'overheat' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                    {log.action}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ErrorLogs;