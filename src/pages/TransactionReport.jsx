import { LoadingStatus } from '../components/Loading';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMonitor } from '../services/useMonitor';

const categoryLabels = {
  chargingConfirmed: 'Sạc đã xác nhận',
  chargingUnconfirmed: 'Sạc chưa xác nhận',
  topup: 'Nạp ví',
  unknown: 'Chưa xác định',
};
const statusLabels = { completed: 'Hoàn tất', success: 'Thành công', pending: 'Đang chờ', failed: 'Thất bại', cancelled: 'Đã hủy' };
const categoryColors = { chargingConfirmed: 'bg-emerald-50 text-emerald-900', chargingUnconfirmed: 'bg-amber-50 text-amber-900', topup: 'bg-blue-50 text-blue-900', unknown: 'bg-slate-100 text-slate-700' };
const pageSize = 8;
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

function recentRevenueStart() {
  const vietnamNow = Date.now() + 7 * 3600000;
  return new Date(vietnamNow - 29 * 86400000).toISOString().slice(0, 10);
}

export default function TransactionReport({ title, showRevenue = false, token, onUnauthorized }) {
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [fromDate, setFromDate] = useState(() => showRevenue ? recentRevenueStart() : '');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState(() => showRevenue ? 'fromDate=' + fromDate : '');
  const [revision, setRevision] = useState(0);
  const [filterError, setFilterError] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [groupPage, setGroupPage] = useState(1);
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [byCharger, setByCharger] = useState(false);
  const params = new URLSearchParams(query);
  params.set('page', String(page));
  if (showRevenue) params.set('revenue', '1');
  if (showRevenue || category) params.set('category', showRevenue ? 'chargingConfirmed' : category);
  if (appliedSearch) params.set('search', appliedSearch);
  const { data, error } = useMonitor('/admin/transaction-report?' + params, token, onUnauthorized, revision, null);
  const displayedHeadings = showRevenue ? headings.filter(([key]) => key === 'chargingConfirmed') : headings;

  const confirmed = data?.categories.chargingConfirmed;
  const average = confirmed?.count ? Math.round(confirmed.amount / confirmed.count) : null;
  const stations = useMonitor('/admin/stations', token, onUnauthorized, 0, null);
  const chargers = useMonitor('/admin/charger-directory', token, onUnauthorized, 0, null);
  const stationNames = new Map(stations.data?.map(station => [station.id, station.name]));
  const chargerCodes = new Map(chargers.data?.map(charger => [charger.id, charger.code]));
  const pageRows = data?.transactions || [];
  const { total = 0, page: currentPage = 1, pageCount = 1, pageSize: size = 8 } = data?.pagination || {};
  const offset = (currentPage - 1) * size;
  const groups = data?.[byCharger ? 'byCharger' : 'byStation'] || [];
  const groupPageCount = Math.max(1, Math.ceil(groups.length / pageSize));
  const currentGroupPage = Math.min(groupPage, groupPageCount);
  const chart = groups.slice((currentGroupPage - 1) * pageSize, currentGroupPage * pageSize)
    .map(group => ({ ...group, label: groupLabel(group, byCharger, stationNames, chargerCodes) }));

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
    setPage(1);
    setGroupPage(1);
    setQuery(params.size ? `?${params}` : '');
    setRevision(value => value + 1);
  }

  function clearFilter() {
    const start = showRevenue ? recentRevenueStart() : '';
    setFromDate(start);
    setToDate('');
    setMinAmount('');
    setMaxAmount('');
    setFilterError('');
    setSearch('');
    setAppliedSearch('');
    setCategory('');
    setPage(1);
    setGroupPage(1);
    setQuery(start ? 'fromDate=' + start : '');
    setRevision(value => value + 1);
  }

  return (
    <section className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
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
      {!data && !error && <LoadingStatus>Đang tải báo cáo…</LoadingStatus>}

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
                  onChange={event => { setByCharger(event.target.value === 'charger'); setGroupPage(1); }}>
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
                {groupPageCount > 1 && <nav aria-label="Phân trang nhóm doanh thu" className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>{groups.length} nhóm · Trang {currentGroupPage}/{groupPageCount}</span>
                  <div className="flex gap-2">
                    <button type="button" disabled={currentGroupPage === 1} className="rounded border px-3 py-1.5 disabled:opacity-40" onClick={() => setGroupPage(currentGroupPage - 1)}>Trước</button>
                    <button type="button" disabled={currentGroupPage === groupPageCount} className="rounded border px-3 py-1.5 disabled:opacity-40" onClick={() => setGroupPage(currentGroupPage + 1)}>Sau</button>
                  </div>
                </nav>}
              </>
            )}
          </section>
        )}

        <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-semibold">Giao dịch trong kết quả</h2>
              <p className="text-sm text-slate-600">{total} giao dịch phù hợp</p></div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <form className="flex gap-2" onSubmit={event => { event.preventDefault(); setAppliedSearch(search.trim()); setPage(1); }}>
              <input type="search" aria-label="Tìm giao dịch" placeholder="Mã giao dịch, trạm hoặc trụ"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-60"
                value={search} maxLength={120} onChange={event => setSearch(event.target.value)} />
              <button type="submit" className="rounded border px-3 py-1.5 text-sm">Tìm</button>
              </form>
              {!showRevenue && <select aria-label="Loại giao dịch" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}>
                <option value="">Tất cả loại</option>
                {Object.entries(categoryLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>}
            </div>
          </div>
          <p className="text-sm text-slate-600">{showRevenue ? 'Khoảng tiền áp dụng cho số thực thu của từng phiên sạc.' : 'Số tiền của giao dịch sạc đã xác nhận là số đã thu. Các dòng còn lại hiển thị giá trị ghi nhận.'}</p>
          {total === 0 ? <p>Không có giao dịch phù hợp.</p> : (
            <div className="overflow-x-auto">
              <table aria-label="Giao dịch trong kết quả" className="w-full min-w-[730px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600"><tr>{['Mã', 'Phân loại', 'Trạm', 'Trụ', 'Ngày', 'Trạng thái gốc', 'Số tiền'].map(label => (
                  <th key={label} scope="col" className="p-2">{label}</th>
                ))}</tr></thead>
                <tbody>{pageRows.map(tx => (
                  <tr key={tx.id} className="border-t border-slate-100">
                    <th scope="row" className="p-2 font-mono text-xs font-medium">{tx.id}</th>
                    <td className="p-2"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${categoryColors[tx.category] || categoryColors.unknown}`}>{categoryLabels[tx.category] || categoryLabels.unknown}</span></td>
                    <td className="p-2">{stationNames.get(tx.stationId) || tx.stationId || '—'}</td><td className="p-2">{chargerCodes.get(tx.chargerId) || tx.chargerId || '—'}</td>
                    <td className="p-2">{tx.date ? dateFormat.format(new Date(tx.date)) : '—'}</td>
                    <td className="p-2">{tx.receivableStatus === 'voided' ? 'Đã hủy khoản phải thu' : statusLabels[tx.status] || tx.status || '—'}</td><td className="whitespace-nowrap p-2 font-semibold tabular-nums">{formatAmount(tx.amount)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          {pageCount > 1 && <nav aria-label="Phân trang giao dịch" className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
            <p>Hiển thị {offset + 1}–{offset + pageRows.length} / {total}</p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={currentPage === 1} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40" onClick={() => setPage(currentPage - 1)}>Trước</button>
              <span>Trang {currentPage}/{pageCount}</span>
              <button type="button" disabled={currentPage === pageCount} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40" onClick={() => setPage(currentPage + 1)}>Sau</button>
            </div>
          </nav>}
        </section>
      </>}
    </section>
  );
}
