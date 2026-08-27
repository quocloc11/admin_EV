import React, { useState, useEffect } from 'react';
import { Power, Activity, Thermometer, ZapOff, ShieldAlert, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const LiveMonitor = () => {
  // Giả lập dữ liệu thời gian thực từ vi điều khiển gửi lên Firebase
  const [telemetry, setTelemetry] = useState({
    voltage: 221.5, // Volt
    current: 10.2,  // Ampe
    power: 2259,    // Watt
    temperature: 45 // Độ C
  });

  const [isRelayOn, setIsRelayOn] = useState(true);

  // Hiệu ứng nhảy số giả lập thời gian thực
  useEffect(() => {
    if (!isRelayOn) return;
    const interval = setInterval(() => {
      setTelemetry(prev => ({
        ...prev,
        voltage: 220 + Math.random() * 3,
        current: 10 + Math.random() * 0.5,
        power: (220 * 10) + Math.random() * 50,
        temperature: 45 + Math.random() * 1
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, [isRelayOn]);

  const handleEmergencyStop = () => {
    if (window.confirm('CẢNH BÁO: Bấm OK sẽ ngắt rơ-le phần cứng trạm này ngay lập tức!')) {
      setIsRelayOn(false);
      setTelemetry({ voltage: 0, current: 0, power: 0, temperature: 35 });
      // TODO: Cập nhật field 'relay_status': false lên Firebase để mạch tắt điện
      alert('Đã gửi lệnh ngắt rơ-le xuống Trạm A1!');
    }
  };

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center space-x-4">
        <Link to="/stations" className="p-2 bg-gray-200 rounded-full hover:bg-gray-300 transition">
          <ArrowLeft size={20} className="text-gray-700" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Giám Sát Trạm: A1 - IUH</h1>
          <p className="text-gray-500 text-sm mt-1">Hardware ID: ESP32_001 | Cập nhật: Live 🟢</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Khu vực thông số cảm biến */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <Activity className="text-blue-500 mb-3" size={32} />
            <p className="text-gray-500 text-sm font-semibold">ĐIỆN ÁP (V)</p>
            <h3 className="text-4xl font-black text-gray-800 mt-2">{telemetry.voltage.toFixed(1)} <span className="text-lg text-gray-500 font-medium">V</span></h3>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <Power className="text-orange-500 mb-3" size={32} />
            <p className="text-gray-500 text-sm font-semibold">DÒNG ĐIỆN (A)</p>
            <h3 className="text-4xl font-black text-gray-800 mt-2">{telemetry.current.toFixed(2)} <span className="text-lg text-gray-500 font-medium">A</span></h3>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <ShieldAlert className="text-purple-500 mb-3" size={32} />
            <p className="text-gray-500 text-sm font-semibold">CÔNG SUẤT HIỆN TẠI</p>
            <h3 className="text-4xl font-black text-gray-800 mt-2">{(telemetry.power / 1000).toFixed(2)} <span className="text-lg text-gray-500 font-medium">kW</span></h3>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <Thermometer className={`${telemetry.temperature > 50 ? 'text-red-500' : 'text-green-500'} mb-3`} size={32} />
            <p className="text-gray-500 text-sm font-semibold">NHIỆT ĐỘ MẠCH</p>
            <h3 className="text-4xl font-black text-gray-800 mt-2">{telemetry.temperature.toFixed(1)} <span className="text-lg text-gray-500 font-medium">°C</span></h3>
          </div>
        </div>

        {/* Khu vực điều khiển Rơ-le */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Điều Khiển Phần Cứng</h2>

          <div className="flex-1 flex flex-col items-center justify-center">
            <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-6 shadow-inner ${isRelayOn ? 'bg-green-100' : 'bg-red-100'}`}>
              <Power size={48} className={isRelayOn ? 'text-green-600' : 'text-red-600'} />
            </div>
            <p className="text-lg font-bold text-gray-800 mb-1">Trạng thái Rơ-le</p>
            <p className={`text-sm font-bold ${isRelayOn ? 'text-green-600' : 'text-red-600'}`}>
              {isRelayOn ? 'ĐANG ĐÓNG MẠCH (SẠC)' : 'ĐÃ NGẮT (OFF)'}
            </p>
          </div>

          <button
            onClick={handleEmergencyStop}
            disabled={!isRelayOn}
            className={`w-full mt-4 py-4 rounded-xl font-black flex justify-center items-center text-lg transition-all ${isRelayOn ? 'bg-red-600 text-white hover:bg-red-700 shadow-lg' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
          >
            <ZapOff className="mr-2" size={24} /> NGẮT ĐIỆN KHẨN CẤP
          </button>
        </div>
      </div>
    </div>
  );
};

export default LiveMonitor;