import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { DEVICE_API_URL } from '../services/deviceApiConfig';

export default function PairingSetup({ device, onClose }) {
  const [qr, setQr] = useState('');
  const [expired, setExpired] = useState(false);
  const code = device.pairingCode + '|' + DEVICE_API_URL;
  const pairingUrl = 'http://192.168.4.1/?mode=pair#pair=' + encodeURIComponent(code);

  useEffect(() => {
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
      {expired ? <p role="status">Mã đã hết hạn. Hãy cấp mã mới tại thẻ trụ.</p> : <>
        <p className="text-sm">Mã dùng một lần, hết hạn lúc {new Date(device.expiresAt).toLocaleTimeString('vi-VN')}.</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Kết nối điện thoại với mạng cài đặt hiện trên TFT của đúng ESP32.</li>
          <li>Quét QR để mở trang ghép, hoặc vào 192.168.4.1 và dán mã bên dưới.</li>
          <li>Chọn Wi-Fi, nhập mật khẩu rồi bấm Save.</li>
        </ol>
        {qr && <img src={qr} alt="QR mở trang ghép ESP32" width="200" height="200" />}
        <label className="block text-sm font-medium">Mã ghép trụ
          <input readOnly value={code} onFocus={event => event.currentTarget.select()}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 font-mono" />
        </label>
      </>}
      <button type="button" onClick={onClose} className="rounded-lg border border-teal-300 bg-white px-3 py-2 text-sm">Đóng cấu hình</button>
    </section>
  );
}
