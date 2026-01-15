import React from 'react';
import { useStore } from '../context/StoreContext';
import { OrderStatus, PromotionStatus } from '../types';
import { Card } from '../components/Common';
import { DollarSign, ShoppingBag, Clock, TrendingUp, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const { orders, expenses, settings, promotions, payments } = useStore();

  const today = new Date().toISOString().split('T')[0];
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  // FIX: Revenue must come from PAYMENTS (Cash collected), NOT Orders (Sales value)
  // This automatically excludes unpaid orders and ensures accuracy.
  const todaysPayments = payments.filter(p => p.date.startsWith(today));
  const todaysRevenue = todaysPayments.reduce((sum, p) => sum + p.amount, 0);
  
  const todaysOrders = orders.filter(o => o.createdAt.startsWith(today));
  
  const pendingOrders = orders.filter(o => o.status === OrderStatus.RECEIVED || o.status === OrderStatus.IN_PROGRESS).length;
  
  // FIX: Month revenue from payments
  const monthPayments = payments.filter(p => p.date >= startOfMonth);
  const monthRevenue = monthPayments.reduce((sum, p) => sum + p.amount, 0);
  const monthExpenses = expenses.filter(e => e.date >= startOfMonth).reduce((sum, e) => sum + e.amount, 0);

  const activePromos = promotions.filter(p => p.status === PromotionStatus.ACTIVE).length;

  const stats = [
    { label: "Today's Revenue", value: `${settings.currency}${todaysRevenue.toFixed(2)}`, icon: DollarSign, color: "text-green-600", bg: "bg-green-100" },
    { label: "Today's Orders", value: todaysOrders.length, icon: ShoppingBag, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Pending Orders", value: pendingOrders, icon: Clock, color: "text-orange-600", bg: "bg-orange-100" },
    { label: "Net Income (Mo)", value: `${settings.currency}${(monthRevenue - monthExpenses).toFixed(2)}`, icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-100" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Card key={i} className="flex items-center">
            <div className={`p-3 rounded-full ${stat.bg} ${stat.color} mr-4`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Recent Orders">
          {orders.slice(0, 5).map(order => (
            <div key={order.id} className="flex justify-between items-center py-3 border-b last:border-0">
              <div>
                <p className="font-medium text-slate-900">{order.customerName}</p>
                <p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()} • {order.items.length} items</p>
              </div>
              <div className="text-right">
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  order.status === 'READY' ? 'bg-green-100 text-green-800' : 
                  order.status === 'CANCELLED' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-800'
                }`}>
                  {order.status}
                </span>
                <p className="text-sm font-bold mt-1">{settings.currency}{order.totalAmount.toFixed(2)}</p>
              </div>
            </div>
          ))}
          <div className="mt-4 pt-2 text-center border-t">
            <Link to="/orders" className="text-blue-600 text-sm font-medium hover:underline">View All Orders</Link>
          </div>
        </Card>

        <div className="space-y-6">
           <Card title="Quick Actions">
            <div className="grid grid-cols-2 gap-4">
              <Link to="/pos" className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg text-center transition-colors">
                <ShoppingBag className="w-8 h-8 mx-auto text-blue-600 mb-2" />
                <span className="font-medium text-blue-900">New Order (POS)</span>
              </Link>
              <Link to="/customers" className="p-4 bg-slate-50 hover:bg-slate-100 rounded-lg text-center transition-colors">
                <div className="w-8 h-8 mx-auto text-slate-600 mb-2 flex items-center justify-center border-2 border-slate-300 rounded-full">+</div>
                <span className="font-medium text-slate-900">Add Customer</span>
              </Link>
            </div>
          </Card>

          <Card className="flex items-center justify-between">
            <div className="flex items-center">
               <div className="p-3 rounded-full bg-yellow-100 text-yellow-600 mr-4">
                <Tag className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">Active Promotions</p>
                <p className="text-2xl font-bold text-slate-900">{activePromos}</p>
              </div>
            </div>
            <Link to="/marketing" className="text-sm text-blue-600 hover:underline">Manage</Link>
          </Card>
        </div>
      </div>
    </div>
  );
};