import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMonitor } from '../services/useMonitor';

const categoryLabels = {
  chargingConfirmed: 'Sạc đã xác nhận',
  chargingUnconfirmed: 'Sạc chưa xác nhận',
  topup: 'Nạp ví',
  unknown: 'Chưa xác định',
};
const headings = [
  ['chargingConfirmed', 'Doanh thu sạc đã xác nhận'],
  ['chargingUnconfirmed', 'Giá trị sạc chưa xác nhận'],
  ['topup', 'Giá trị yêu cầu nạp ví'],
  ['unknown', 'Giá trị chưa phân loại'],
];
const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

function formatAmount(value) {
  return value == null ? '—' : currency.format(value);
}

function groupLabel(group, byCharger, stationNames, chargerCodes) {
  const station = group.stationId ? (stationNames.get(group.stationId) || `Trạm ${group.stationId}`) : 'Trạm chưa xác định';
  if (!byCharger) return station;
  const charger = group.chargerId ? `Trụ ${chargerCodes.get(group.chargerId) || group.chargerId}` : 'Trụ chưa xác định';
  return `${station} · ${charger}`;
}

export default function TransactionReport({ title, showRevenue = false, token, onUnauthorized }) {
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [filterError, setFilterError] = useState('');
  const [byCharger, setByCharger] = useState(false);
  const { data, error } = useMonitor('/admin/transaction-report' + query, token, onUnauthorized, revision, null);
  const displayedHeadings = showRevenue ? headings.filter(([key]) => key === 'chargingConfirmed') : headings;
  const displayedTransactions = data?.transactions.filter(tx => !showRevenue || tx.category === 'chargingConfirmed') || [];
  const confirmed = data?.categories.chargingConfirmed;
  const average = confirmed?.count ? Math.round(confirmed.amount / confirmed.count) : null;
  const stations = useMonitor(showRevenue ? '/admin/stations' : null, token, onUnauthorized);
  const chargers = useMonitor(showRevenue ? '/chargers' : null, token, onUnauthorized);
  const stationNames = new Map(stations.data?.map(station => [station.id, station.name]));
  const chargerCodes = new Map(chargers.data?.map(charger => [charger.id, charger.code]));
  const groups = data?.[byCharger ? 'byCharger' : 'byStation'] || [];
  const chart = groups.map(group => ({ ...group, label: groupLabel(group, byCharger, stationNames, chargerCodes) }));

  function applyFilter(event) {
    event.preventDefault();
    const amounts = [minAmount, maxAmount].filter(value => value !== '');
    if (amounts.some(value => !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) ||
        (minAmount !== '' && maxAmount !== '' && Number(minAmount) > Number(maxAmount))) {
      setFilterError('Nhập số nguyên VND không âm. Số tiền tối thiểu phải nhỏ hơn hoặc bằng tối đa.');
      return;
    }
    if (fromDate && toDate && fromDate > toDate) {
      setFilterError('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
      return;
    }
    const params = new URLSearchParams();
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    if (minAmount !== '') params.set('minAmount', minAmount);
    if (maxAmount !== '') params.set('maxAmount', maxAmount);
    setFilterError('');
    setQuery(params.size ? `?${params}` : '');
    setRevision(value => value + 1);
  }

  function clearFilter() {
    setFromDate('');
    setToDate('');
    setMinAmount('');
    setMaxAmount('');
    setFilterError('');
    setQuery('');
    setRevision(value => value + 1);
  }

  return (
    <section className="mx-auto max-w-7xl space-y-6 p-6 md:p-8">
      <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
      <form onSubmit={applyFilter} className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
        <label className="block text-sm font-medium">Từ ngày
          <input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)} className="mt-1 block rounded border border-slate-300 p-2" />
        </label>
        <label className="block text-sm font-medium">Đến ngày
          <input type="date" value={toDate} onChange={event => setToDate(event.target.value)} className="mt-1 block rounded border border-slate-300 p-2" />
        </label>
        <label className="block text-sm font-medium">Tối thiểu (VND)
          <input type="text" inputMode="numeric" value={minAmount} onChange={event => setMinAmount(event.target.value)}
            className="mt-1 block w-44 rounded border border-slate-300 px-3 py-2" />
        </label>
        <label className="block text-sm font-medium">Tối đa (VND)
          <input type="text" inputMode="numeric" value={maxAmount} onChange={event => setMaxAmount(event.target.value)}
            className="mt-1 block w-44 rounded border border-slate-300 px-3 py-2" />
        </label>
        <button type="submit" className="rounded bg-blue-700 px-4 py-2 font-medium text-white">Áp dụng</button>
        <button type="button" onClick={clearFilter} className="rounded border border-slate-300 px-4 py-2">Xóa lọc</button>
      </form>
      <p className="text-sm text-slate-600">Kỳ báo cáo theo giờ Việt Nam. Doanh thu ghi nhận theo ngày thực thu. Khoảng tiền áp dụng cho số thực thu của từng phiên trong kỳ.</p>
      {filterError && <p role="alert" className="text-red-700">{filterError}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!data && !error && <p role="status">Đang tải báo cáo…</p>}

      {data && <>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {displayedHeadings.map(([key, label]) => (
            <div key={key} className="rounded-xl bg-white p-4 shadow-sm">
              <dt className="text-sm text-slate-600">{label}</dt>
              <dd className="text-xl font-semibold">{formatAmount(data.categories[key].amount)}</dd>
              <dd className="text-sm text-slate-600">{data.categories[key].count} giao dịch</dd>
            </div>
          ))}
          {showRevenue && <>
            <div className="rounded-xl bg-white p-4 shadow-sm"><dt className="text-sm text-slate-600">Giao dịch sạc xác nhận</dt><dd className="text-xl font-semibold">{confirmed?.count ?? 0}</dd></div>
            <div className="rounded-xl bg-white p-4 shadow-sm"><dt className="text-sm text-slate-600">Thực thu trung bình mỗi giao dịch</dt><dd className="text-xl font-semibold">{formatAmount(average)}</dd></div>
          </>}
        </dl>

        {showRevenue && (
          <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Doanh thu sạc đã xác nhận</h2>
              <label>Nhóm theo{' '}
                <select className="rounded border border-slate-300 p-2" value={byCharger ? 'charger' : 'station'}
                  onChange={event => setByCharger(event.target.value === 'charger')}>
                  <option value="station">Trạm</option>
                  <option value="charger">Trụ trong từng trạm</option>
                </select>
              </label>
            </div>
            {chart.length === 0 ? <p>Chưa có doanh thu sạc đã xác nhận trong khoảng này.</p> : (
              <>
                <div className="overflow-x-auto">
                  <div style={{ height: 320, minWidth: Math.max(320, chart.length * 110) }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chart} margin={{ left: 12, right: 12, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="label" interval={0} height={45} />
                        <YAxis tickFormatter={value => value.toLocaleString('vi-VN')} width={80} />
                        <Tooltip formatter={formatAmount} />
                        <Bar dataKey="amount" name="Doanh thu" fill="#1d4ed8" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table aria-label="Doanh thu theo nhóm" className="w-full text-left">
                    <thead><tr><th scope="col" className="p-2">Nhóm</th><th scope="col" className="p-2">Giao dịch</th>
                      <th scope="col" className="p-2 text-right">Doanh thu</th></tr></thead>
                    <tbody>{chart.map(row => (
                      <tr key={JSON.stringify([row.stationId, row.chargerId])} className="border-t border-slate-100">
                        <th scope="row" className="p-2 font-medium">{row.label}</th>
                        <td className="p-2">{row.count}</td><td className="p-2 text-right tabular-nums">{formatAmount(row.amount)}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="text-xl font-semibold">Giao dịch trong kết quả</h2>
          <p className="text-sm text-slate-600">{showRevenue ? 'Khoảng tiền áp dụng cho số thực thu của từng phiên sạc.' : 'Số tiền của giao dịch sạc đã xác nhận là số đã trừ ví. Các dòng còn lại hiển thị giá trị ghi nhận.'}</p>
          {displayedTransactions.length === 0 ? <p>Không có giao dịch phù hợp.</p> : (
            <div className="overflow-x-auto">
              <table aria-label="Giao dịch trong kết quả" className="w-full text-left">
                <thead><tr>{['Mã', 'Phân loại', 'Trạm', 'Trụ', 'Ngày', 'Trạng thái gốc', 'Số tiền'].map(label => (
                  <th key={label} scope="col" className="p-2">{label}</th>
                ))}</tr></thead>
                <tbody>{displayedTransactions.map(tx => (
                  <tr key={tx.id} className="border-t border-slate-100">
                    <th scope="row" className="p-2 font-medium">{tx.id}</th>
                    <td className="p-2">{categoryLabels[tx.category]}</td>
                    <td className="p-2">{stationNames.get(tx.stationId) || tx.stationId || '—'}</td><td className="p-2">{chargerCodes.get(tx.chargerId) || tx.chargerId || '—'}</td>
                    <td className="p-2">{tx.date ? dateFormat.format(new Date(tx.date)) : '—'}</td>
                    <td className="p-2">{tx.status || '—'}</td><td className="p-2 tabular-nums">{formatAmount(tx.amount)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </>}
    </section>
  );
}
