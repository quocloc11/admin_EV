import React, { useState } from 'react';
import { Filter, Download } from 'lucide-react';

const TransactionHistory = () => {
  const [transactions, setTransactions] = useState([
    { id: 'TRX-0982', rfid: 'RFID_A4B2', station: 'Trạm A1', startTime: '10:00 26/08', endTime: '11:30 26/08', kwh: 12.5, cost: '37,500đ', status: 'Hoàn thành' },
    { id: 'TRX-0983', rfid: 'RFID_C9F1', station: 'Trạm B1', startTime: '10:15 26/08', endTime: 'Đang sạc...', kwh: 5.2, cost: 'Tạm tính: 15,600đ', status: 'Đang sạc' },
    { id: 'TRX-0984', rfid: 'RFID_88D3', station: 'Trạm A2', startTime: '09:40 26/08', endTime: '09:42 26/08', kwh: 0, cost: '0đ', status: 'Lỗi rơ-le' },
  ]);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Lịch Sử Giao Dịch & Sạc</h1>
        <div className="flex space-x-3">
          <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-semibold flex items-center hover:bg-gray-50 transition">
            <Filter size={18} className="mr-2" /> Lọc dữ liệu
          </button>
          <button className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center hover:bg-green-700 transition">
            <Download size={18} className="mr-2" /> Xuất Excel
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-sm uppercase tracking-wider border-b border-gray-100">
              <th className="p-4 font-semibold">Mã GD</th>
              <th className="p-4 font-semibold">Mã RFID / Trạm</th>
              <th className="p-4 font-semibold">Thời gian (Bắt đầu - Kết thúc)</th>
              <th className="p-4 font-semibold text-center">Điện Năng</th>
              <th className="p-4 font-semibold text-right">Thành Tiền</th>
              <th className="p-4 font-semibold">Trạng Thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {transactions.map((trx) => (
              <tr key={trx.id} className="hover:bg-gray-50 transition">
                <td className="p-4 font-semibold text-gray-800">{trx.id}</td>
                <td className="p-4">
                  <p className="font-mono text-sm text-blue-600 font-bold">{trx.rfid}</p>
                  <p className="text-xs text-gray-500 font-medium">{trx.station}</p>
                </td>
                <td className="p-4 text-sm text-gray-600">
                  <p>In: {trx.startTime}</p>
                  <p>Out: {trx.endTime}</p>
                </td>
                <td className="p-4 text-center font-bold text-gray-800">{trx.kwh} <span className="text-xs text-gray-500">kWh</span></td>
                <td className="p-4 text-right font-bold text-gray-800">{trx.cost}</td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${trx.status === 'Hoàn thành' ? 'bg-green-100 text-green-700' :
                      trx.status === 'Đang sạc' ? 'bg-blue-100 text-blue-700' :
                        'bg-red-100 text-red-700'
                    }`}>
                    {trx.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionHistory;