import { ArrowRight, BatteryCharging, MapPin, Wallet as WalletIcon } from 'lucide-react';
import { BusyButton, LoadingStatus } from '../components/Loading';
import { useCallback, useState } from 'react';
import { Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import Login from './Login';
import { api } from '../services/api';
import { describeUpdate, useMonitor } from '../services/useMonitor';

const ignore = () => {};
const money = value => Number(value ?? 0).toLocaleString('vi-VN') + ' đ';

function DataStatus({ result, empty }) {
  if (result.error) return <p role="alert">{result.error}</p>;
  if (!result.data) return <LoadingStatus>Đang tải…</LoadingStatus>;
  if (Array.isArray(result.data) && !result.data.length) return <p>{empty}</p>;
  return null;
}

function Landing() {
  return <section className="grid overflow-hidden rounded-3xl bg-slate-950 text-white md:grid-cols-[1.3fr_1fr]">
    <div className="relative z-10 p-7 sm:p-12 lg:p-16">
      <h1 className="max-w-lg text-4xl font-bold leading-tight tracking-tight sm:text-6xl">Sẵn sàng cho chuyến đi tiếp theo</h1>
      <p className="mt-5 max-w-sm text-base leading-relaxed text-slate-300">Tìm trạm sạc gần bạn, theo dõi phiên sạc và quản lý số dư ví trên EV Charge.</p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <a href="/app/" className="inline-flex items-center gap-2 rounded-full bg-emerald-300 px-5 py-3 font-semibold text-slate-950 hover:bg-emerald-200">
          Mở ứng dụng sạc <ArrowRight size={18} aria-hidden="true" />
        </a>
        <Link to="/stations" className="inline-flex items-center gap-2 rounded-full px-3 py-3 font-semibold text-slate-100 hover:bg-white/10">
          <MapPin size={18} aria-hidden="true" /> Xem trạm sạc
        </Link>
      </div>
    </div>
    <div aria-hidden="true" className="relative hidden min-h-80 place-items-center overflow-hidden bg-gradient-to-br from-teal-950 via-slate-950 to-emerald-900 md:grid">
      <div className="absolute h-80 w-80 rounded-full border border-emerald-200/20" />
      <div className="absolute h-64 w-64 rounded-full border border-emerald-200/20" />
      <div className="grid h-44 w-44 -rotate-12 place-items-center rounded-[2.5rem] border border-emerald-100/30 bg-emerald-200/10 shadow-2xl shadow-emerald-500/30">
        <BatteryCharging size={86} strokeWidth={1.4} className="text-emerald-200" />
      </div>
      <div className="absolute right-[13%] top-[19%] rounded-2xl border border-white/15 bg-slate-900 p-3 text-teal-200"><MapPin size={25} /></div>
      <div className="absolute bottom-[19%] left-[13%] rounded-2xl border border-white/15 bg-slate-900 p-3 text-teal-200"><WalletIcon size={25} /></div>
    </div>
  </section>;
}

function Stations() {
  const stations = useMonitor('/stations', null, ignore);
  return <section><h1 className="text-2xl font-bold">Trạm sạc</h1>
    <DataStatus result={stations} empty="Chưa có trạm sạc." />
    <ul className="grid gap-4 pt-4 md:grid-cols-2">{stations.data?.map(station => (
      <li key={station.id} className="rounded-xl bg-white p-5">
        <Link className="font-bold text-blue-700" to={`/stations/${encodeURIComponent(station.id)}`}>{station.name || station.id}</Link>
        <p>{station.location || 'Chưa có địa chỉ'}</p><p>{station.status || 'Chưa rõ trạng thái'}</p>
      </li>
    ))}</ul>
  </section>;
}

function Station({ token, onUnauthorized }) {
  const { id } = useParams();
  const query = '?stationId=' + encodeURIComponent(id);
  const chargers = useMonitor('/chargers' + query, null, ignore);
  const sessions = useMonitor(token ? '/me/sessions' + query : null, token, onUnauthorized);
  return <section className="space-y-3"><h1 className="text-2xl font-bold">Trạm {id}</h1>
    <DataStatus result={chargers} empty="Chưa đăng ký trụ sạc." />
    {chargers.data?.map(charger => <article className="rounded-xl bg-white p-4" key={charger.id}>
      <strong>Trụ {charger.code || charger.id}</strong>
      <p>{charger.status === 'pending_setup' ? 'Chờ kích hoạt' : charger.offline ? 'Chưa thấy tín hiệu mới' : charger.status}</p>
      <p>Relay {charger.relayClosed == null ? 'chưa rõ' : charger.relayClosed ? 'đóng' : 'ngắt'}</p>
      {charger.source === 'device' && !charger.offline && <p>{charger.voltage ?? '—'} V · {charger.current ?? '—'} A · {charger.temperature ?? '—'} °C</p>}
      <p>{charger.source === 'device' ? 'Dữ liệu thiết bị' : 'Chưa có dữ liệu đo từ thiết bị'} · {describeUpdate(charger.lastSeenAt)}</p>
    </article>)}
    <h2 className="font-bold">Phiên sạc của tôi</h2>
    {!token ? <Link className="text-blue-700" to="/login">Đăng nhập để xem phiên sạc</Link>
      : <><DataStatus result={sessions} empty="Chưa có phiên sạc tại trạm." />
        {sessions.data?.map(session => <p key={session.id}><Link className="text-blue-700" to={`/sessions/${encodeURIComponent(session.id)}`}>
          {session.id} · {session.status}</Link></p>)}</>}
  </section>;
}

function Session({ token, onUnauthorized }) {
  const { id } = useParams();
  const result = useMonitor('/me/sessions/' + encodeURIComponent(id), token, onUnauthorized);
  return <section className="space-y-3"><h1 className="text-2xl font-bold">Phiên {id}</h1><DataStatus result={result} />
    {result.data && <>
      <p>{result.data.status} · {result.data.reason || 'Chưa có lý do dừng'} · {describeUpdate(result.data.updatedAt)}</p>
      <p>Điện năng {result.data.energyKwh?.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) ?? '—'} kWh</p>
      {result.data.elapsedSec != null && <p>Thời gian sạc {Math.floor(result.data.elapsedSec / 60)} phút {result.data.elapsedSec % 60} giây</p>}
      {result.data.receipt && <>
        <p>Đơn giá {money(result.data.receipt.pricePerKwh)}/kWh</p>
        <p className="font-bold">Tổng phí {money(result.data.receipt.totalVnd)}</p>
        <p>Đã thu {money(result.data.receipt.collectedVnd)} · Còn phải trả {money(result.data.receipt.dueVnd)}</p>
      </>}
      {result.data.paymentStatus === 'paid' && <p>Đã thanh toán {money(result.data.chargedAmount)}</p>}
      {result.data.amountDue > 0 && <p>Còn phải thanh toán {money(result.data.amountDue)}</p>}
      {result.data.payment && <div className="rounded bg-white p-4">
        <img width="220" height="220" src={result.data.payment.qrUrl} alt="QR thanh toán phiên sạc" />
        <p>Nội dung chuyển khoản {result.data.payment.code}</p>
        <p>Đang chờ xác nhận giao dịch.</p>
      </div>}
    </>}
  </section>;
}

function Wallet({ token, onUnauthorized }) {
  const result = useMonitor('/me', token, onUnauthorized);
  const [amount, setAmount] = useState('');
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function topup(event) {
    event.preventDefault();
    setError('');
    setRequest(null);
    setPending(true);
    try {
      setRequest(await api('/payment/create-topup-url', { method: 'POST', token,
        body: { amount: Number(amount), paymentMethod: 'bank_qr' } }));
    } catch (error) {
      if (error.status === 401) onUnauthorized();
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return <section className="space-y-4"><h1 className="text-2xl font-bold">Ví của tôi</h1>
    <DataStatus result={result} />
    {result.data && <p>Số dư {money(result.data.wallet_balance)}</p>}
    {result.data?.topUpEnabled === true && !result.data?.topUpMomoOnly ? <form className="flex flex-wrap items-end gap-2" onSubmit={topup}>
      <label>Số tiền nạp (VND)<input type="number" min="10000" required step="1" className="ml-2 rounded border px-2 py-1" value={amount} onChange={event => setAmount(event.target.value)} /></label>
      <BusyButton type="submit" busy={pending} busyLabel="Đang tạo mã QR…" className="rounded bg-blue-700 px-3 py-1 text-white">Tạo mã QR</BusyButton>
    </form> : result.data && <p><a href="/app/" className="text-blue-700 underline">Xem tùy chọn nạp ví trong ứng dụng sạc</a></p>}
    {error && <p role="alert">{error}</p>}
    {request && <div><img src={request.qrCodeUrl} alt="QR nạp ví" width="200" height="200" /><p>Nội dung {request.transferContent}</p></div>}
  </section>;
}

function History({ token, onUnauthorized }) {
  const result = useMonitor('/me/transactions', token, onUnauthorized);
  return <section><h1 className="text-2xl font-bold">Lịch sử giao dịch</h1>
    <DataStatus result={result} empty="Chưa có giao dịch." />
    {result.data?.map(tx => <article key={tx.id} className="my-3 rounded bg-white p-4">
      <strong>{tx.type === 'topup' ? 'Nạp ví' : tx.stationName || 'Phiên sạc'}</strong>
      <p>{money(tx.cost)} · {tx.status || 'Chưa có trạng thái'}</p>
      {tx.sessionId && <Link className="text-blue-700 underline" to={`/sessions/${encodeURIComponent(tx.sessionId)}`}>Xem hóa đơn phiên</Link>}
    </article>)}
  </section>;
}

export default function UserPortal() {
  const [token, setToken] = useState(null);
  const onUnauthorized = useCallback(() => setToken(null), []);
  const auth = { token, onUnauthorized };
  return <div className="min-h-screen bg-slate-100 text-slate-900">
    <header className="border-b bg-white"><nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 p-4">
      <Link to="/" className="font-black text-blue-700">EV CHARGE</Link>
      <Link to="/stations">Trạm sạc</Link><Link to="/wallet">Ví</Link><Link to="/history">Lịch sử</Link>
      <a href="/app/" className="font-medium text-blue-700">Mở ứng dụng sạc trên Web</a>
      <Link to="/admin" className="ml-auto">Quản trị</Link>
      {token ? <button onClick={onUnauthorized}>Đăng xuất</button> : <Link to="/login">Đăng nhập</Link>}
    </nav></header>
    <main className="mx-auto max-w-5xl p-5"><Routes>
      <Route index element={<Landing />} />
      <Route path="stations" element={<Stations />} />
      <Route path="stations/:id" element={<Station {...auth} />} />
      <Route path="login" element={token ? <Navigate to="/stations" replace /> : <Login onLoginSuccess={setToken} />} />
      <Route path="wallet" element={token ? <Wallet {...auth} /> : <Navigate to="/login" replace />} />
      <Route path="history" element={token ? <History {...auth} /> : <Navigate to="/login" replace />} />
      <Route path="sessions/:id" element={token ? <Session {...auth} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></main>
  </div>;
}
