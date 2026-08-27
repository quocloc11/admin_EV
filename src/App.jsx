// src/App.jsx
import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';

// --- IMPORT CÁC TRANG (PAGES) ---
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MapMonitor from './pages/MapMonitor';
import StationManager from './pages/StationManager';
import LiveMonitor from './pages/LiveMonitor';
import ErrorLogs from './pages/ErrorLogs';
import LoadBalancing from './pages/LoadBalancing'; // <--- Import Cân bằng tải
import TransactionHistory from './pages/TransactionHistory';
import UsersRFID from './pages/UsersRFID';
import Billing from './pages/Billing';
import Settings from './pages/Settings';
import { pushMockDataToFirestore } from './seedData';

// --- IMPORT ICONS CỦA LUCIDE-REACT ---
import {
  LayoutDashboard,
  Map,
  PlugZap,
  AlertOctagon,
  ServerCrash,
  FileText,
  Users,
  CreditCard,
  Settings as SettingsIcon,
  LogOut
} from 'lucide-react';

const SidebarItem = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </Link>
  );
};

function App() {
  // 1. LUÔN ĐẶT CÁC HOOK Ở TRÊN CÙNG (Không vi phạm Rules of Hooks)
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    pushMockDataToFirestore();
  }, []);

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  // 2. CÂU LỆNH ĐIỀU KIỆN ĐẶT SAU CÁC HOOK
  if (!isAuthenticated) {
    return (
      <Router>
        <Routes>
          <Route path="/login" element={<Login onLoginSuccess={() => setIsAuthenticated(true)} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    );
  }

  // Nếu ĐÃ đăng nhập, hiển thị giao diện Admin
  return (
    <Router>
      <div className="flex h-screen bg-gray-100 overflow-hidden">

        {/* --- SIDEBAR MENU --- */}
        <aside className="w-64 bg-gray-900 flex flex-col shadow-xl z-20">
          <div className="p-6 flex items-center justify-center border-b border-gray-800">
            <h1 className="text-2xl font-black text-white tracking-wider">EV <span className="text-blue-500">ADMIN</span></h1>
          </div>

          <div className="overflow-y-auto flex-1">
            <nav className="p-4 space-y-1 mt-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-3 mt-4">Hệ Thống</p>
              <SidebarItem to="/" icon={<LayoutDashboard size={18} />} label="Tổng Quan" />
              <SidebarItem to="/map" icon={<Map size={18} />} label="Bản Đồ Trạm Sạc" />
              <SidebarItem to="/stations" icon={<PlugZap size={18} />} label="Quản Lý Thiết Bị" />
              <SidebarItem to="/dlb" icon={<ServerCrash size={18} />} label="Cân Bằng Tải (DLB)" />
              <SidebarItem to="/errors" icon={<AlertOctagon size={18} />} label="Cảnh Báo Lỗi" />

              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-3 mt-6">Vận Hành</p>
              <SidebarItem to="/transactions" icon={<FileText size={18} />} label="Lịch Sử Giao Dịch" />
              <SidebarItem to="/users" icon={<Users size={18} />} label="Người Dùng & RFID" />
              <SidebarItem to="/billing" icon={<CreditCard size={18} />} label="Thống Kê Doanh Thu" />

              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-3 mt-6">Cài Đặt</p>
              <SidebarItem to="/settings" icon={<SettingsIcon size={18} />} label="Cấu Hình Hệ Thống" />
            </nav>
          </div>

          {/* Nút Đăng xuất ở cuối Sidebar */}
          <div className="p-4 border-t border-gray-800">
            <button
              onClick={handleLogout}
              className="flex items-center space-x-3 p-3 w-full rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-500 transition-colors"
            >
              <LogOut size={18} />
              <span className="font-medium text-sm">Đăng xuất</span>
            </button>
          </div>
        </aside>

        {/* --- MAIN CONTENT (NỘI DUNG CHÍNH) --- */}
        <main className="flex-1 overflow-y-auto bg-[#F4F7FE]">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/map" element={<MapMonitor />} />
            <Route path="/stations" element={<StationManager />} />
            <Route path="/stations/:id" element={<LiveMonitor />} />
            <Route path="/dlb" element={<LoadBalancing />} />
            <Route path="/errors" element={<ErrorLogs />} />
            <Route path="/users" element={<UsersRFID />} />
            <Route path="/transactions" element={<TransactionHistory />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

      </div>
    </Router>
  );
}

export default App;