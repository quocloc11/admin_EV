import { BusyButton } from '../components/Loading';
import { useState } from 'react';
import { CreditCard, Database, Receipt, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfirm } from '../components/ConfirmDialog';
import { useMonitor } from '../services/useMonitor';
import { api } from '../services/api';

const input = 'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm';
const currency = new Intl.NumberFormat('vi-VN');
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

function Setting({ label, value }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
    <dt className="text-slate-600">{label}</dt>
    <dd className="break-all font-semibold text-slate-950">{value}</dd>
  </div>;
}

export default function Settings({ token, onUnauthorized }) {
  const ask = useConfirm();
  const [revision, setRevision] = useState(0);
  const [stationId, setStationId] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const settings = useMonitor('/admin/operating-settings', token, onUnauthorized, revision, null);
  const stations = useMonitor('/admin/stations', token, onUnauthorized, revision, null);
  const stationList = (stations.data || []).filter(item => item.name);
  const station = stationList.find(item => item.id === stationId);
  const current = settings.data;
  const scaledStation = stationList.find(item => item.id === current?.scaledBillingStationId);

  async function savePrice(event) {
    event.preventDefault();
    const nextPrice = Number(price);
    if (!station || !Number.isSafeInteger(nextPrice) || nextPrice <= 0) {
      setFeedback({ error: true, text: 'Nhập đơn giá nguyên lớn hơn 0.' });
      return;
    }
    if (nextPrice === station.price_per_kwh) return;
    if (!await ask({ title: 'Cập nhật đơn giá', confirmLabel: 'Lưu đơn giá',
      description: `Áp dụng ${currency.format(nextPrice)} ₫/kWh cho các phiên mới tại ${station.name}.` })) return;

    setSaving(true);
    setFeedback(null);
    try {
      await api(`/admin/stations/${encodeURIComponent(station.id)}`, { token, method: 'PUT', body: { price_per_kwh: nextPrice } });
      setRevision(value => value + 1);
      setFeedback({ text: 'Đã lưu đơn giá. Các phiên mới sẽ dùng mức giá này.' });
    } catch (error) {
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setFeedback({ error: true, text: error.message });
    } finally {
      setSaving(false);
    }
  }

  return <section className="mx-auto max-w-6xl space-y-5 p-4 sm:p-7 lg:p-8">
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-5 text-white sm:p-7">
      <h1 className="text-3xl font-bold tracking-tight">Cấu hình vận hành</h1>
      <button type="button" onClick={() => setRevision(value => value + 1)}
        className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20">
        <RefreshCw size={16} aria-hidden="true" /> Làm mới
      </button>
    </header>

    {settings.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{settings.error}</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <article className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Receipt size={19} className="text-teal-700" aria-hidden="true" /> Biểu giá trạm</h2>
        {stations.error && <p role="alert" className="text-sm text-rose-800">{stations.error}</p>}
        <form className="space-y-3" onSubmit={savePrice}>
          <label className="block text-sm font-medium">Trạm sạc
            <select value={stationId} disabled={saving || !stations.data} className={`mt-1 ${input}`}
              onChange={event => {
                setStationId(event.target.value);
                setPrice(stationList.find(item => item.id === event.target.value)?.price_per_kwh ?? '');
                setFeedback(null);
              }}>
              <option value="">Chọn trạm</option>
              {stationList.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {station && <>
            <p className="text-sm text-slate-600">Đơn giá hiện tại {Number.isFinite(station.price_per_kwh) ? `${currency.format(station.price_per_kwh)} ₫/kWh` : 'chưa cấu hình'}</p>
            {station.updatedAt && <p className="text-xs text-slate-600">Cập nhật trạm lúc {dateTime.format(new Date(station.updatedAt))}</p>}
            {station.billingScale > 1 && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">Trạm tính phí theo điện năng quy đổi ×{currency.format(station.billingScale)}.</p>}
            <label className="block text-sm font-medium">Đơn giá mới (₫/kWh)
              <input type="number" min="1" step="1" required value={price} disabled={saving}
                onChange={event => setPrice(event.target.value)} className={`mt-1 ${input}`} />
            </label>
            <BusyButton type="submit" busy={saving} busyLabel="Đang lưu…" disabled={Number(price) === station.price_per_kwh}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Lưu thay đổi
            </BusyButton>
          </>}
        </form>
        {feedback && <p role={feedback.error ? 'alert' : 'status'} className={`text-sm ${feedback.error ? 'text-rose-800' : 'text-teal-800'}`}>{feedback.text}</p>}
      </article>

      <div className="space-y-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold"><CreditCard size={19} className="text-teal-700" aria-hidden="true" /> Thanh toán</h2>
          <dl className="mt-2 divide-y divide-slate-100">
            <Setting label="Phương thức của phiên mới" value={current ? current.paymentMode === 'qr' ? 'VietQR' : 'Ví' : '—'} />
            <Setting label="Cấu hình VietQR" value={current ? current.vietQrConfigured ? 'Đã cấu hình' : 'Chưa cấu hình' : '—'} />
            <Setting label="Nạp ví" value={current ? current.walletTopUpEnabled ? 'Đang bật' : 'Đang tắt' : '—'} />
          </dl>
          <Link to="/admin/transactions" className="text-sm font-semibold text-teal-800 hover:underline">Xem giao dịch</Link>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Database size={19} className="text-teal-700" aria-hidden="true" /> Môi trường backend</h2>
          <dl className="mt-2 divide-y divide-slate-100">
            <Setting label="Kho dữ liệu" value={current ? current.firestoreMode === 'emulator' ? 'Firestore Emulator' : 'Cloud Firestore' : '—'} />
            <Setting label="Trạm tính phí quy đổi" value={current ? scaledStation?.name || current.scaledBillingStationId || 'Chưa bật' : '—'} />
          </dl>
          <p className="text-xs text-slate-600">Thông số thanh toán và môi trường được đọc từ cấu hình backend.</p>
        </article>
      </div>
    </div>
  </section>;
}
