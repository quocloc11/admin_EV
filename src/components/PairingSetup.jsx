import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { resolveDeviceApiUrl } from '../services/deviceApiConfig';

export default function PairingSetup({ device, charger, onClose }) {
  const [qr, setQr] = useState('');
  const [expired, setExpired] = useState(false);
  const confirmed = charger?.lastSeenAt && !charger.offline &&
    Date.parse(charger.lastSeenAt) >= Date.parse(device.expiresAt) - 10 * 60_000 &&
    charger.enrollmentState === 'redeemed';
  const apiUrl = resolveDeviceApiUrl(device.apiUrl);
  const pairingUrl = apiUrl ? 'http://192.168.4.1/?mode=pair#pair=' + encodeURIComponent(device.pairingCode + '|' + apiUrl) : null;

  useEffect(() => {
    if (!pairingUrl) return;
    let active = true;
    QRCode.toDataURL(pairingUrl, { width: 200, margin: 2 }).then(
      image => { if (active) setQr(image); },
      () => { if (active) setQr(''); },
    );
    const timer = setTimeout(() => setExpired(true), Math.max(0, Date.parse(device.expiresAt) - Date.now()));
    return () => { active = false; clearTimeout(timer); };
  }, [pairingUrl, device.expiresAt]);

  return (
    <section className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-4" aria-label="Ghép ESP32">
      <h3 className="font-semibold text-teal-950">Ghép ESP32 · {device.code}</h3>
      {confirmed ? <p role="status" className="font-medium text-teal-900">Đã nhận tín hiệu từ ESP32. Trụ đã kích hoạt.</p>
        : !pairingUrl ? <p role="alert">Chưa có địa chỉ API phù hợp. Đặt EV_INSTALL_DEVICE_API_URL trên backend rồi cấp mã mới.</p>
        : expired ? <p role="status">Mã đã hết hạn. Hãy cấp mã mới tại thẻ trụ.</p> : <>
        <p className="text-sm">Mã dùng một lần, hết hạn lúc {new Date(device.expiresAt).toLocaleTimeString('vi-VN')}.</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Trên điện thoại, vào Wi-Fi và kết nối mạng <strong>EV-Setup</strong> theo thông tin trên màn hình trụ.</li>
          <li>Quay lại tab Admin trên điện thoại và bấm <strong>Mở trang ESP32</strong> bên dưới.</li>
          <li>Chọn Wi-Fi 2.4 GHz của trạm, nhập mật khẩu rồi lưu. Kết nối lại Wi-Fi của trạm và quay lại Admin để xem xác nhận.</li>
        </ol>
        <a href={pairingUrl} target="_blank" rel="noreferrer"
          className="inline-flex rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white">
          Mở trang ESP32
        </a>
        {qr && <details className="text-sm">
          <summary className="cursor-pointer">Đang mở Admin trên máy tính? Dùng QR</summary>
          <p className="my-2">Kết nối điện thoại với EV-Setup rồi dùng camera quét mã.</p>
          <img src={qr} alt="QR mở trang ghép ESP32" width="200" height="200" />
        </details>}
      </>}
      <button type="button" onClick={onClose} className="rounded-lg border border-teal-300 bg-white px-3 py-2 text-sm">Đóng cấu hình</button>
    </section>
  );
}
