import React from 'react';
import { DollarSign, TrendingUp, Zap, CreditCard } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Billing = () => {
  // Dữ liệu doanh thu giả lập
  const revenueData = [
    { name: 'Thứ 2', revenue: 450000 },
    { name: 'Thứ 3', revenue: 520000 },
    { name: 'Thứ 4', revenue: 380000 },
    { name: 'Thứ 5', revenue: 650000 },
    { name: 'Thứ 6', revenue: 590000 },
    { name: 'Thứ 7', revenue: 850000 },
    { name: 'CN', revenue: 920000 },
  ];

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Thống Kê Doanh Thu</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-r from-blue-600 to-blue-400 p-6 rounded-2xl shadow-md text-white flex justify-between items-center">
          <div>
            <p className="text-blue-100 text-sm font-semibold mb-1">DOANH THU TUẦN NÀY</p>
            <h3 className="text-3xl font-black">4,360,000 đ</h3>
          </div>
          <div className="bg-white/20 p-4 rounded-xl"><DollarSign size={28} /></div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm font-semibold mb-1">TỔNG ĐIỆN NĂNG BÁN RA</p>
            <h3 className="text-3xl font-black text-gray-800">1,245 <span className="text-lg text-gray-500 font-medium">kWh</span></h3>
          </div>
          <div className="bg-yellow-50 p-4 rounded-xl"><Zap className="text-yellow-500" size={28} /></div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm font-semibold mb-1">TRUNG BÌNH MỖI PHIÊN</p>
            <h3 className="text-3xl font-black text-gray-800">35,000 đ</h3>
          </div>
          <div className="bg-green-50 p-4 rounded-xl"><TrendingUp className="text-green-500" size={28} /></div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold text-gray-800 mb-6 flex items-center">
          <CreditCard className="mr-2 text-blue-500" size={20} /> Biểu đồ doanh thu 7 ngày qua
        </h2>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280' }} tickFormatter={(value) => `${value / 1000}k`} />
              <Tooltip formatter={(value) => `${value.toLocaleString()} đ`} cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '3 3' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Billing;