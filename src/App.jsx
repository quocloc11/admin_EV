import ConfirmProvider from './components/ConfirmDialog';
import { useDispatch, useSelector } from 'react-redux';
import { restoreAdminSession, retry, signedIn, signedOut } from './store/adminSession';
import { LoadingStatus } from './components/Loading';
import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';

// --- IMPORT CÁC TRANG (PAGES) ---
import Login from './pages/Login';
import UserPortal from './pages/UserPortal';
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

const SidebarItem = ({ to, icon, label, onNavigate }) => {
  const location = useLocation();
  const isActive = location.pathname === to || (to !== '/admin' && location.pathname.startsWith(to + '/'));
  return (
    <Link to={to} aria-current={isActive ? 'page' : undefined} onClick={onNavigate} className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${isActive ? 'bg-teal-700 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </Link>
  );
};

function AdminPortal() {
  const dispatch = useDispatch();
  const { token, role, status, error } = useSelector(state => state.adminSession);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const handleLogout = useCallback(() => dispatch(signedOut()), [dispatch]);

  useEffect(() => {
    if (status !== 'restoring') return;
    const controller = new AbortController();
    dispatch(restoreAdminSession(token, controller.signal));
    return () => controller.abort();
  }, [dispatch, status, token]);

  if (status === 'restoring' || status === 'restoreFailed') {
    return <main className="grid min-h-dvh place-items-center bg-slate-50 p-4">
      <div className="max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-bold">EV Admin</h1>
        {status === 'restoring' ? <LoadingStatus>Đang kiểm tra phiên đăng nhập…</LoadingStatus> : <>
          <p role="alert" className="text-sm text-slate-700">{error}</p>
          <button type="button" className="rounded-lg bg-teal-700 px-4 py-2 text-white"
            onClick={() => dispatch(retry())}>Thử lại</button>
          <button type="button" className="ml-2 rounded-lg border px-4 py-2" onClick={handleLogout}>Đăng xuất</button>
        </>}
      </div>
    </main>;
  }

  if (status === 'signedOut') {
    return <Routes>
      <Route path="login" element={<Login admin onLoginSuccess={(token, role) => dispatch(signedIn({ token, role }))} />} />
      <Route path="*" element={<Navigate to="/admin/login" replace
        state={{ returnTo: location.pathname + location.search + location.hash }} />} />
    </Routes>;
  }

  if (role === 'counter') {
    return <div className="min-h-dvh bg-slate-50">
      <header className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <h1 className="font-bold">Quầy cấp thẻ</h1>
        <button type="button" className="rounded border border-slate-500 px-3 py-1" onClick={handleLogout}>Đăng xuất</button>
      </header>
      <Routes>
        <Route path="users" element={<UsersRFID token={token} onUnauthorized={handleLogout} />} />
        <Route path="*" element={<Navigate to="/admin/users" replace />} />
      </Routes>
    </div>;
  }

  const returnTo = location.state?.returnTo;
  const adminDestination = typeof returnTo === 'string' && /^\/admin(?:[/?#]|$)/.test(returnTo)
    ? returnTo : '/admin';

  // Nếu ĐÃ đăng nhập, hiển thị giao diện Admin
  return (
      <div className="flex h-dvh flex-col overflow-hidden bg-gray-100 md:flex-row">

        <header className="flex items-center justify-between bg-slate-900 p-3 text-white md:hidden">
          <Link to="/admin" className="font-bold" onClick={() => setMenuOpen(false)}>EV ADMIN</Link>
          <button type="button" aria-expanded={menuOpen} aria-controls="admin-menu"
            className="rounded border border-slate-500 px-3 py-1" onClick={() => setMenuOpen(open => !open)}>
            Menu quản trị
          </button>
        </header>
        <aside id="admin-menu" className={`${menuOpen ? 'flex' : 'hidden'} max-h-[55dvh] w-full shrink-0 flex-col bg-gray-900 shadow-xl md:flex md:max-h-none md:w-64`}>
          <div className="p-6 flex items-center justify-center border-b border-gray-800">
            <h1 className="text-2xl font-black text-white tracking-wider">EV <span className="text-blue-500">ADMIN</span></h1>
          </div>

          <div className="overflow-y-auto flex-1">
            <nav className="p-4 space-y-1 mt-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-3 mt-4">Hệ Thống</p>
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin" icon={<LayoutDashboard size={18} />} label="Tổng quan" />
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/map" icon={<Map size={18} />} label="Bản đồ trạm" />
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/stations" icon={<PlugZap size={18} />} label="Trạm và trụ sạc" />
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/dlb" icon={<ServerCrash size={18} />} label="Giám sát tải" />
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/errors" icon={<AlertOctagon size={18} />} label="Cảnh báo thiết bị" />

              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-3 mt-6">Vận Hành</p>
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/transactions" icon={<FileText size={18} />} label="Giao dịch" />
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/users" icon={<Users size={18} />} label="Thẻ RFID" />
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/billing" icon={<CreditCard size={18} />} label="Doanh thu" />

              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 ml-3 mt-6">Cài Đặt</p>
              <SidebarItem onNavigate={() => setMenuOpen(false)} to="/admin/settings" icon={<SettingsIcon size={18} />} label="Cấu hình" />
            </nav>
          </div>

          {/* Nút Đăng xuất ở cuối Sidebar */}
          <div className="p-4 border-t border-gray-800">
            <button
              onClick={() => { setMenuOpen(false); handleLogout(); }}
              className="flex items-center space-x-3 p-3 w-full rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-500 transition-colors"
            >
              <LogOut size={18} />
              <span className="font-medium text-sm">Đăng xuất</span>
            </button>
          </div>
        </aside>

        {/* --- MAIN CONTENT (NỘI DUNG CHÍNH) --- */}
        <main className="min-w-0 flex-1 overflow-y-auto bg-slate-50">
          <Routes>
            <Route index element={<Dashboard token={token} onUnauthorized={handleLogout} />} />
            <Route path="map" element={<MapMonitor token={token} onUnauthorized={handleLogout} />} />
            <Route path="stations" element={<StationManager token={token} onUnauthorized={handleLogout} />} />
            <Route path="stations/:id" element={<LiveMonitor token={token} onUnauthorized={handleLogout} />} />
            <Route path="dlb" element={<LoadBalancing token={token} onUnauthorized={handleLogout} />} />
            <Route path="errors" element={<ErrorLogs token={token} onUnauthorized={handleLogout} />} />
            <Route path="users" element={<UsersRFID token={token} onUnauthorized={handleLogout} canManageStaff />} />
            <Route path="transactions" element={<TransactionHistory token={token} onUnauthorized={handleLogout} />} />
            <Route path="billing" element={<Billing token={token} onUnauthorized={handleLogout} />} />
            <Route path="settings" element={<Settings token={token} onUnauthorized={handleLogout} />} />
            <Route path="login" element={<Navigate to={adminDestination} replace />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>

      </div>
  );
}

export default function App() {
  return <Router><Routes>
    <Route path="/admin/*" element={<ConfirmProvider><AdminPortal /></ConfirmProvider>} />
    <Route path="/*" element={<UserPortal />} />
  </Routes></Router>;
}