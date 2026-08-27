import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Activity, AlertTriangle, BatteryCharging } from 'lucide-react';
import { Link } from 'react-router-dom';

// Tạo icon ghim bản đồ với các màu khác nhau
const createCustomIcon = (color) => {
  return new L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const icons = {
  Active: createCustomIcon('#22c55e'),     // Xanh lá
  Overloaded: createCustomIcon('#f97316'), // Cam
  Damaged: createCustomIcon('#ef4444'),    // Đỏ
};

const MapMonitor = () => {
  // Giả lập tọa độ các trạm (đang đặt quanh khu vực Nguyễn Văn Bảo)
  const stations = [
    { id: 1, name: 'Trạm A1 - Nhà xe', lat: 10.8222, lng: 106.6875, status: 'Active', power: '0 kWh' },
    { id: 2, name: 'Trạm A2 - Cổng chính', lat: 10.8218, lng: 106.6878, status: 'Overloaded', power: '22.5 kWh' },
    { id: 3, name: 'Trạm B1 - Khu V', lat: 10.8226, lng: 106.6870, status: 'Damaged', power: '0 kWh' },
  ];

  return (
    <div className="p-8 h-full flex flex-col">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Bản Đồ Phân Bố Trạm Sạc</h1>

      <div className="flex space-x-6 mb-4 bg-white p-4 rounded-xl shadow-sm w-fit">
        <div className="flex items-center"><div className="w-4 h-4 rounded-full bg-green-500 mr-2"></div> <span className="text-sm font-semibold">Sẵn sàng / Đang sạc</span></div>
        <div className="flex items-center"><div className="w-4 h-4 rounded-full bg-orange-500 mr-2"></div> <span className="text-sm font-semibold">Cảnh báo quá tải</span></div>
        <div className="flex items-center"><div className="w-4 h-4 rounded-full bg-red-500 mr-2"></div> <span className="text-sm font-semibold">Lỗi phần cứng</span></div>
      </div>

      <div className="flex-1 bg-white p-2 rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
        <MapContainer center={[10.8222, 106.6875]} zoom={17} style={{ height: '100%', width: '100%', borderRadius: '12px' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {stations.map((station) => (
            <Marker key={station.id} position={[station.lat, station.lng]} icon={icons[station.status]}>
              <Popup>
                <div className="text-center p-1">
                  <h3 className="font-bold text-lg text-gray-800">{station.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">Trạng thái: <span className="font-bold">{station.status}</span></p>
                  <Link to={`/stations/${station.id}`} className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-bold inline-block mt-1">
                    Xem chi tiết
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapMonitor;