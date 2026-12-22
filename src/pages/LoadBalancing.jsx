import { BusyButton, LoadingStatus } from '../components/Loading';
import { useConfirm } from '../components/useConfirm';
import { useEffect, useRef, useState } from 'react';
import { Activity, FlaskConical, Zap } from 'lucide-react';
import { api } from '../services/api';
import { overloadTestStatus } from '../services/alertStatus';
import { Link } from 'react-router-dom';
import { describeUpdate, useMonitor } from '../services/useMonitor';

const defaultDemoLimitKw = 20;

function demoLoads(limit) {
  return Array.from({ length: 3 }, () => Math.round(limit * (0.65 + Math.random() * 0.7) * 100) / 100);
}

function SimulatedLoadPanel() {
  const [limit, setLimit] = useState(defaultDemoLimitKw);
  const [draftLimit, setDraftLimit] = useState(String(defaultDemoLimitKw));
  const [loads, setLoads] = useState(() => demoLoads(defaultDemoLimitKw));
  useEffect(() => {
    const timer = setInterval(() => setLoads(demoLoads(limit)), 2500);
    return () => clearInterval(timer);
  }, [limit]);
  const format = value => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

  function applyLimit(event) {
    event.preventDefault();
    const next = Number(draftLimit);
    if (!Number.isSafeInteger(next) || next < 1 || next > 1000) return;
    setLimit(next);
    setLoads(demoLoads(next));
  }

  return <section aria-label="Tải mô phỏng" className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-bold">Tải mô phỏng</h2>
        <p className="text-sm text-slate-700">Số ngẫu nhiên mỗi 2,5 giây. Quá tải khi công suất lớn hơn {format(limit)} kW mỗi trụ.</p>
      </div>
      <form onSubmit={applyLimit} className="flex items-end gap-2">
        <label className="grid gap-1 text-sm font-semibold">Ngưỡng quá tải (kW)
          <input type="number" min={1} max={1000} step={1} required value={draftLimit}
            onChange={event => setDraftLimit(event.target.value)} className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-2" />
        </label>
        <button type="submit" className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Áp dụng</button>
      </form>
    </div>
    <div className="grid gap-2 sm:grid-cols-3">
      {loads.map((load, index) => <div key={index} className="rounded-xl bg-white p-3">
        <p className="text-sm font-medium">Trụ mô phỏng {index + 1}</p>
        <p className="text-xl font-bold tabular-nums">{format(load)} kW</p>
        <p className={load > limit ? 'text-sm font-semibold text-rose-800' : 'text-sm text-teal-800'}>
          {load > limit ? 'Quá tải mô phỏng' : 'Trong ngưỡng mô phỏng'}
        </p>
      </div>)}
    </div>
  </section>;
}

export default function LoadBalancing({ token, onUnauthorized }) {
  const ask = useConfirm();
  const [showDemo, setShowDemo] = useState(false);
  const [chargerId, setChargerId] = useState('');
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [simulatedLoad, setSimulatedLoad] = useState(null);
  const testRun = useRef(null);
  useEffect(() => () => testRun.current?.abort(), []);
  const [feedback, setFeedback] = useState(null);
  const stations = useMonitor('/admin/stations', token, onUnauthorized);
  const data = useMonitor('/chargers', token, onUnauthorized);
  const chargers = data.data || [];
  const names = new Map(stations.data?.map(station => [station.id, station.name]));
  const powered = chargers.filter(charger => !charger.offline && Number.isFinite(charger.powerW));
  const total = powered.reduce((sum, charger) => sum + charger.powerW, 0);

  const charger = chargers.find(item => item.id === chargerId);
  const scope = charger?.stationId ? encodeURIComponent(charger.stationId) : '';
  const sessions = useMonitor(scope ? `/admin/stations/${scope}/sessions` : null, token, onUnauthorized, revision, 15000);
  const alerts = useMonitor(scope ? `/admin/alerts?stationId=${scope}` : null, token, onUnauthorized, revision, 15000);
  const active = sessions.data?.find(item => item.chargerId === chargerId && item.status === 'charging');
  const ready = charger?.status === 'charging' && charger.relayClosed === true && charger.deviceManaged &&
    !charger.monitoringOnly && !charger.offline && !charger.maintenance && active && !active.stopRequestedAt;
  const tests = (alerts.data || []).filter(alert => alert.reason === 'overload_test' && alert.chargerId === chargerId).slice(0, 5);

  async function runTest() {
    if (!ready || testRun.current || !await ask({ title: 'Mô phỏng quá tải', confirmLabel: 'Chạy kiểm thử',
      description: `Tải giả lập sẽ tăng đến ngưỡng kiểm thử. Khi đó trụ ${charger.code || charger.id} sẽ nhận yêu cầu ngắt điện và kết thúc phiên đang sạc.` })) return;
    if (testRun.current) return;
    const controller = new AbortController();
    testRun.current = controller;
    setPending(true);
    setFeedback(null);
    try {
      for (const load of [25, 50, 75, 100]) {
        if (controller.signal.aborted) return;
        setSimulatedLoad(load);
        await new Promise(resolve => setTimeout(resolve, 750));
      }
      if (controller.signal.aborted) return;
      await api(`/admin/sessions/${encodeURIComponent(active.id)}/overload-test`, {
        method: 'POST', token, signal: controller.signal,
      });
      setRevision(value => value + 1);
      setFeedback({ sessionId: active.id, text: 'Đã đạt ngưỡng mô phỏng và gửi yêu cầu dừng. Đang chờ trụ xác nhận đã ngắt điện.' });
    } catch (error) {
      if (controller.signal.aborted) return;
      if ([401, 403].includes(error.status)) onUnauthorized();
      else setFeedback({ text: error.message, error: true });
    } finally {
      testRun.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return <section className="mx-auto max-w-7xl space-y-5 p-4 md:p-8">
    <header className="rounded-2xl bg-slate-900 p-5 text-white">
      <Zap size={21} className="mb-2 text-teal-200" aria-hidden="true" />
      <h1 className="text-3xl font-bold">Giám sát tải sạc</h1>
      <p className="mt-2 text-sm text-slate-300">Theo dõi công suất đo tại từng trụ.</p>
    </header>
    <button type="button" aria-pressed={showDemo} onClick={() => setShowDemo(value => !value)}
      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">
      {showDemo ? 'Ẩn tải mô phỏng' : 'Hiện tải mô phỏng'}
    </button>
    {showDemo && <SimulatedLoadPanel />}
    {(data.error || stations.error) && <p role="alert">{data.error || stations.error}</p>}
    <p className="rounded-xl bg-white p-4"><strong>{powered.length ? total.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' W' : 'Chưa có số đo công suất'}</strong>
      {data.data ? ` · ${powered.length}/${chargers.length} trụ có số đo` : ''}</p>
    {!data.data && !data.error && <LoadingStatus>Đang tải dữ liệu trụ…</LoadingStatus>}
    {data.data?.length === 0 && <p>Chưa có trụ sạc.</p>}
    {chargers.length > 0 && <div className="overflow-x-auto rounded-xl bg-white p-4">
      <table className="w-full whitespace-nowrap text-left">
        <thead><tr>{['Trạm', 'Trụ', 'Trạng thái', 'Điện áp', 'Dòng điện', 'Công suất', 'Cập nhật'].map(label =>
          <th className="p-2" scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{chargers.map(charger => <tr className="border-t border-slate-100" key={charger.id}>
          <td className="p-2">{charger.stationId ? <Link className="text-blue-700 underline" to={`/admin/stations/${encodeURIComponent(charger.stationId)}`}>
            {names.get(charger.stationId) || charger.stationId}</Link> : '—'}</td>
          <td className="p-2">{charger.code || charger.id}</td><td className="p-2">{charger.status}</td>
          <td className="p-2">{charger.voltage ?? '—'} V</td><td className="p-2">{charger.current ?? '—'} A</td>
          <td className="p-2">{charger.powerW ?? '—'} W</td><td className="p-2">{describeUpdate(charger.lastSeenAt)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <section aria-labelledby="overload-test" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-800"><FlaskConical size={20} aria-hidden="true" /></span>
        <div><h2 id="overload-test" className="text-lg font-bold text-slate-950">Kiểm thử quá tải từ xa</h2>
          <p className="text-sm text-slate-600">Tải giả lập tăng đến 100% ngưỡng kiểm thử rồi hệ thống yêu cầu trụ ngắt điện.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">Trụ cần kiểm thử
          <select className="min-h-10 max-w-full rounded-xl border border-slate-300 bg-white px-3" value={chargerId} disabled={pending}
            onChange={event => { setChargerId(event.target.value); setFeedback(null); setSimulatedLoad(null); }}>
            <option value="">Chọn trụ sạc</option>
            {chargers.filter(item => item.deviceManaged && item.stationId && !item.monitoringOnly).map(item => <option key={item.id} value={item.id}>
              {item.code || item.id} · {names.get(item.stationId) || item.stationId}
            </option>)}
          </select>
        </label>
        <BusyButton busy={pending} busyLabel="Đang gửi…" disabled={!ready || feedback?.sessionId === active?.id && Boolean(active)}
          className="min-h-10 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-45"
          onClick={runTest}>Chạy kiểm thử</BusyButton>
      </div>
      {simulatedLoad !== null && <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
        <label htmlFor="simulated-overload" className="block font-medium">Tải giả lập · {simulatedLoad}% ngưỡng kiểm thử</label>
        <progress id="simulated-overload" max={100} value={simulatedLoad}
          className={`h-3 w-full ${simulatedLoad === 100 ? 'accent-red-600' : 'accent-teal-700'}`} />
        {simulatedLoad === 100 && <p className="font-semibold text-red-700">Quá tải mô phỏng</p>}
      </div>}
      {charger && !ready && !feedback && <p className="text-sm text-slate-600">Trụ cần có phiên đang sạc, relay đóng và còn kết nối.</p>}
      {(sessions.error || alerts.error) && <p role="alert" className="text-sm text-rose-800">{sessions.error || alerts.error}</p>}
      {feedback && (feedback.error || !tests.some(test => test.sessionId === feedback.sessionId)) && <p role={feedback.error ? 'alert' : 'status'} className="text-sm">{feedback.text}</p>}
      {charger && <div className="border-t border-slate-100 pt-3">
        <h3 className="flex items-center gap-2 font-semibold"><Activity size={16} aria-hidden="true" /> Kết quả gần đây</h3>
        {alerts.data && tests.length === 0 && <p className="mt-2 text-sm text-slate-600">Chưa có kiểm thử cho trụ này.</p>}
        <ul className="mt-2 divide-y divide-slate-100">{tests.map(test => <li key={test.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
          <span className="font-semibold">{test.testStatus === 'pending' && charger.offline
            ? 'Chưa xác nhận · Trụ mất kết nối' : overloadTestStatus(test)}</span>
          <span className="text-slate-600">{describeUpdate(test.resolvedAt || test.createdAt)}</span>
        </li>)}</ul>
      </div>}
    </section>
  </section>;
}
