import { useState } from 'react';
import { API_URL } from '../services/apiConfig';

const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

function firmwareUrl(value) {
  try {
    const url = new URL(value.trim());
    if (url.protocol === 'http:' && !url.username && !url.password && !url.search && !url.hash &&
        !['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(url.hostname) &&
        url.pathname.replace(/\/+$/, '') === '/api') return url.origin + '/api';
  } catch {
    return null;
  }
  return null;
}

export default function DeviceSetup({ device, onClose }) {
  const [apiAddress, setApiAddress] = useState(firmwareUrl(API_URL) || '');
  const url = firmwareUrl(apiAddress);

  function download() {
    if (!url) return;
    const header = [
      '#pragma once',
      '#define ENABLE_BACKEND_SESSIONS ' + (device.monitoringOnly ? '0' : '1'),
      'constexpr char TELEMETRY_WIFI_SSID[] = "CHANGE_ME";',
      'constexpr char TELEMETRY_WIFI_PASSWORD[] = "CHANGE_ME";',
      'constexpr char TELEMETRY_API_BASE[] = ' + JSON.stringify(url) + ';',
      'constexpr char TELEMETRY_CHARGER_ID[] = ' + JSON.stringify(device.id) + ';',
      'constexpr char TELEMETRY_DEVICE_KEY[] = ' + JSON.stringify(device.deviceKey) + ';',
      '',
    ].join('\n');
    const objectUrl = URL.createObjectURL(new Blob([header], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'TelemetryConfig.h';
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return <section aria-labelledby="device-setup-title" className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50 p-4">
    <h3 id="device-setup-title" className="font-bold text-teal-950">Cấu hình ESP32 · {device.code || device.id}</h3>
    <p className="text-sm text-teal-900">Với ESP32 mới đã nạp firmware chung, kết nối mạng EV-Setup và dán mã ghép dưới đây vào trang 192.168.4.1. Mã chỉ hiện ở lần cấp này và chứa khóa riêng của trụ.</p>
    <div className="grid gap-3 md:grid-cols-2">
      <label className="text-sm font-medium">ID trụ<input className={field} value={device.id} readOnly /></label>
      <label className="text-sm font-medium">Khóa thiết bị<input className={field + ' font-mono'} autoComplete="off" value={device.deviceKey} readOnly /></label>
    </div>
    {!device.monitoringOnly && <label className="block text-sm font-medium">Mã ghép trụ
      <input className={field + ' font-mono'} autoComplete="off" readOnly
        value={device.id + ':' + device.deviceKey} onFocus={event => event.currentTarget.select()} />
    </label>}
    <label className="block text-sm font-medium">Địa chỉ API mà ESP32 truy cập được
      <input className={field} type="url" value={apiAddress} onChange={event => setApiAddress(event.target.value)}
        placeholder="http://192.168.1.13:5000/api" />
    </label>
    {!url && <p className="text-xs text-teal-900">Nhập địa chỉ HTTP của backend trên mạng của ESP32, có đuôi /api.</p>}
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={!url} onClick={download}
        className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Tải TelemetryConfig.h</button>
      <button type="button" onClick={onClose} className="rounded-lg border border-teal-300 px-3 py-2 text-sm">Đóng cấu hình</button>
    </div>
  </section>;
}
