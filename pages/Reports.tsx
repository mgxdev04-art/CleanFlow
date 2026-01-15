import React from 'react';
import { useStore } from '../context/StoreContext';
import { Card } from '../components/Common';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { OrderStatus } from '../types';

export const Reports: React.FC = () => {
  const { orders, expenses, settings, promotions, payments } = useStore();

  // --- DATA PROCESSING ---
  
  // FIX: Total Revenue must be sum of actual payments, not order totals.
  const totalRevenue = payments.reduce((acc, p) => acc + p.amount, 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  const netIncome = totalRevenue - totalExpenses;

  // Revenue by Service (Sales Breakdown)
  // FIX: Must EXCLUDE Cancelled orders to avoid inflating sales figures.
  const serviceRevenueMap: Record<string, number> = {};
  orders
    .filter(o => o.status !== OrderStatus.CANCELLED)
    .forEach(order => {
      order.items.forEach(item => {
        serviceRevenueMap[item.serviceName] = (serviceRevenueMap[item.serviceName] || 0) + item.totalPrice;
      });
    });
    
  const serviceData = Object.keys(serviceRevenueMap).map(name => ({
    name,
    value: serviceRevenueMap[name]
  })).sort((a, b) => b.value - a.value).slice(0, 5);

  // Daily Revenue (Last 7 days)
  // FIX: Use payments table to reflect actual cash flow.
  const last7Days: Record<string, number> = {};
  [...Array(7)].forEach((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    last7Days[dateStr] = 0;
  });

  payments.forEach(payment => {
    const dateStr = payment.date.split('T')[0];
    if (last7Days[dateStr] !== undefined) {
      last7Days[dateStr] += payment.amount;
    }
  });

  const revenueData = Object.keys(last7Days).reverse().map(date => ({
    date: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
    amount: last7Days[date]
  }));

  // Promotion Metrics
  const totalDiscountsGiven = orders
    .filter(o => o.status !== OrderStatus.CANCELLED)
    .reduce((sum, o) => sum + (o.discountAmount || 0), 0);
  
  const promoStats = promotions.map(p => {
    const usage = orders.filter(o => o.promotionId === p.id && o.status !== OrderStatus.CANCELLED);
    const totalDiscount = usage.reduce((sum, o) => sum + (o.discountAmount || 0), 0);
    const revenueGenerated = usage.reduce((sum, o) => sum + o.totalAmount, 0);
    return {
      name: p.name,
      code: p.code,
      redemptions: usage.length,
      discountGiven: totalDiscount,
      revenue: revenueGenerated
    };
  }).filter(p => p.redemptions > 0).sort((a, b) => b.redemptions - a.redemptions);


  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Business Reports</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-100">
          <p className="text-sm text-blue-600 font-medium">Total Revenue</p>
          <p className="text-2xl font-bold text-blue-900">{settings.currency}{totalRevenue.toFixed(2)}</p>
        </Card>
        <Card className="bg-red-50 border-red-100">
          <p className="text-sm text-red-600 font-medium">Total Expenses</p>
          <p className="text-2xl font-bold text-red-900">{settings.currency}{totalExpenses.toFixed(2)}</p>
        </Card>
        <Card className="bg-green-50 border-green-100">
          <p className="text-sm text-green-600 font-medium">Net Profit</p>
          <p className="text-2xl font-bold text-green-900">{settings.currency}{netIncome.toFixed(2)}</p>
        </Card>
        <Card className="bg-purple-50 border-purple-100">
          <p className="text-sm text-purple-600 font-medium">Total Discounts</p>
          <p className="text-2xl font-bold text-purple-900">{settings.currency}{totalDiscountsGiven.toFixed(2)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 h-80">
          <h3 className="text-lg font-semibold mb-4">Revenue (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{fontSize: 12}} />
              <YAxis tick={{fontSize: 12}} />
              <Tooltip formatter={(value) => `${settings.currency}${Number(value).toFixed(2)}`} />
              <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 h-80">
          <h3 className="text-lg font-semibold mb-4">Top Services by Revenue</h3>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={serviceData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {serviceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${settings.currency}${Number(value).toFixed(2)}`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 font-semibold text-lg">Promotion Performance</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b">
              <tr>
                <th className="px-6 py-4 whitespace-nowrap">Promotion</th>
                <th className="px-6 py-4 whitespace-nowrap">Code</th>
                <th className="px-6 py-4 whitespace-nowrap text-right">Redemptions</th>
                <th className="px-6 py-4 whitespace-nowrap text-right">Total Discount</th>
                <th className="px-6 py-4 whitespace-nowrap text-right">Revenue Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {promoStats.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">No promotions redeemed yet.</td></tr>
              ) : (
                promoStats.map((p, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium whitespace-nowrap">{p.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap"><span className="bg-slate-100 px-2 py-1 rounded text-xs font-mono">{p.code}</span></td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">{p.redemptions}</td>
                    <td className="px-6 py-4 text-right text-red-600 whitespace-nowrap">{settings.currency}{p.discountGiven.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right text-green-600 whitespace-nowrap">{settings.currency}{p.revenue.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};