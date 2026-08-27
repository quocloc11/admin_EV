import React, { useState } from 'react';
import { Search, Plus, Ban, CheckCircle } from 'lucide-react';

const UsersRFID = () => {
  const [users, setUsers] = useState([
    { id: 'U001', name: 'Nguyễn Văn A', rfid: 'RFID_A4B2', phone: '0901234567', balance: '150,000đ', status: 'Active' },
    { id: 'U002', name: 'Trần Thị B', rfid: 'RFID_C9F1', phone: '0912345678', balance: '50,000đ', status: 'Active' },
    { id: 'U003', name: 'Lê Văn C', rfid: 'RFID_88D3', phone: '0987654321', balance: '0đ', status: 'Blocked' },
  ]);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Quản Lý Người Dùng & Thẻ RFID</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center hover:bg-blue-700 transition">
          <Plus size={20} className="mr-2" /> Cấp phát thẻ mới
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <div className="relative w-72">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Tìm theo tên, sđt hoặc mã RFID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white text-gray-500 text-sm uppercase tracking-wider border-b border-gray-100">
              <th className="p-4 font-semibold">Khách Hàng</th>
              <th className="p-4 font-semibold">Mã Thẻ RFID</th>
              <th className="p-4 font-semibold">Số Dư (VNĐ)</th>
              <th className="p-4 font-semibold">Trạng Thái</th>
              <th className="p-4 font-semibold text-right">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50 transition">
                <td className="p-4">
                  <p className="font-bold text-gray-800">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.phone}</p>
                </td>
                <td className="p-4 font-mono text-sm text-blue-600 font-semibold">{user.rfid}</td>
                <td className="p-4 font-semibold text-gray-700">{user.balance}</td>
                <td className="p-4">
                  <span className={`flex items-center w-fit px-3 py-1 rounded-full text-xs font-bold ${user.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {user.status === 'Active' ? <CheckCircle size={14} className="mr-1" /> : <Ban size={14} className="mr-1" />}
                    {user.status === 'Active' ? 'Hoạt động' : 'Đã khóa'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button className="text-blue-600 hover:text-blue-800 text-sm font-semibold mr-3">Nạp Tiền</button>
                  <button className="text-red-600 hover:text-red-800 text-sm font-semibold">Khóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsersRFID;