import { Link } from 'react-router-dom';

export default function Settings() {
  return <section className="space-y-4 p-8"><h1 className="text-2xl font-bold">Cấu hình hệ thống</h1><p>Đơn giá được lưu theo từng trạm và áp dụng cho phiên mới.</p><Link to="/admin/stations" className="text-blue-700 underline">Cập nhật đơn giá trạm</Link></section>;
}
