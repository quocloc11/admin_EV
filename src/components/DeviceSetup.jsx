import { resolveDeviceApiUrl } from '../services/deviceApiConfig';

const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

export default function DeviceSetup({ device, onClose }) {
  const apiUrl = resolveDeviceApiUrl(device.apiUrl);
  function download() {
    if (!apiUrl) return;
    const header = [
      '#pragma once',
      '#define ENABLE_BACKEND_SESSIONS ' + (device.monitoringOnly ? '0' : '1'),
      'constexpr char TELEMETRY_WIFI_SSID[] = "CHANGE_ME";',
      'constexpr char TELEMETRY_WIFI_PASSWORD[] = "CHANGE_ME";',
      'constexpr char TELEMETRY_API_BASE[] = ' + JSON.stringify(apiUrl) + ';',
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
    <p className="text-sm text-teal-900">Cấu hình cho firmware giám sát. Tải file và lưu riêng để nạp vào đúng trụ.</p>
    <div className="grid gap-3 md:grid-cols-2">
      <label className="text-sm font-medium">ID trụ<input className={field} value={device.id} readOnly /></label>
      <label className="text-sm font-medium">Khóa thiết bị<input className={field + ' font-mono'} autoComplete="off" value={device.deviceKey} readOnly /></label>
    </div>
    {!apiUrl && <p role="alert">Chưa có địa chỉ API phù hợp. Kiểm tra EV_INSTALL_DEVICE_API_URL trên backend.</p>}
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={download} disabled={!apiUrl}
        className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Tải TelemetryConfig.h</button>
      <button type="button" onClick={onClose} className="rounded-lg border border-teal-300 px-3 py-2 text-sm">Đóng cấu hình</button>
    </div>
  </section>;
}
