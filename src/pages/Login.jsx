// src/pages/Login.jsx
import { Link } from 'react-router-dom';
import { BusyButton } from '../components/Loading';
import { useState } from 'react';
import { api } from '../services/api';
import { Lock, Mail, Zap } from 'lucide-react';

const Login = ({ onLoginSuccess, admin = false }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    if (pending) return;
    setError('');
    setPending(true);
    try {
      const { token } = await api('/auth/login', { method: 'POST', body: { email, password } });
      const { data: user } = await api('/me', { token });
      if (admin && !['admin', 'counter'].includes(user?.role)) throw new Error('Tài khoản chưa có quyền quản trị hoặc quyền nhân viên quầy.');
      onLoginSuccess(token, user?.role);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gray-900 p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-500/20 mb-4">
            <Zap className="text-blue-500" size={32} />
          </div>
          <h1 className="text-3xl font-black text-white tracking-wider">EV <span className="text-blue-500">{admin ? 'ADMIN' : 'CHARGE'}</span></h1>
          <p className="text-gray-400 mt-2 text-sm">{admin ? 'Quản lý trạm sạc điện' : 'Tra cứu trạm, ví và phiên sạc'}</p>
        </div>

        <div className="p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Đăng Nhập</h2>

          {error && (
            <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-semibold mb-4 text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="login-email">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  id="login-email" type="email" autoComplete="username" readOnly={pending}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="ban@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="login-password">Mật khẩu</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  id="login-password" type="password" autoComplete="current-password" readOnly={pending}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <BusyButton
              type="submit" busy={pending} busyLabel="Đang đăng nhập…" spinnerSize={24}
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition duration-200 mt-4"
            >
              Đăng nhập
            </BusyButton>
          </form>
          <Link className="mt-4 block text-blue-700" to="/">Về trang người dùng</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;