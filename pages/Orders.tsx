import React, { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { Order, OrderStatus, OrderItem, PaymentMethod } from '../types';
import { Button, Card, Badge, Modal, Input } from '../components/Common';
import { Eye, Printer, Search, Calendar, Filter, Edit2, Trash2, X, Save, Minus, Plus, DollarSign } from 'lucide-react';

export const Orders: React.FC = () => {
  const { orders, updateOrderStatus, updateOrderItems, deleteOrder, addPayment, settings, currentUser } = useStore();
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  
  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editItems, setEditItems] = useState<OrderItem[]>([]);

  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');

  // Auto-open order from navigation state
  const location = useLocation();
  useEffect(() => {
    if (location.state?.openOrderId) {
      const orderToOpen = orders.find(o => o.id === location.state.openOrderId);
      if (orderToOpen) {
        setViewOrder(orderToOpen);
        // Clear state to prevent reopening on refresh/updates? 
        // React Router state persists, but typically okay for this session.
        // To be cleaner, we could replace history, but skipping for simplicity.
      }
    }
  }, [location.state, orders]);

  // Keep viewOrder in sync with store (e.g. after payment)
  useEffect(() => {
    if (viewOrder) {
      const updated = orders.find(o => o.id === viewOrder.id);
      if (updated) setViewOrder(updated);
    }
  }, [orders]);

  // Filter Logic
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesStatus = filter === 'ALL' || o.status === filter;
      const matchesSearch = 
        o.customerName.toLowerCase().includes(search.toLowerCase()) || 
        o.id.toLowerCase().includes(search.toLowerCase());
      
      let matchesDate = true;
      if (dateRange.start) {
        matchesDate = matchesDate && o.createdAt >= dateRange.start;
      }
      if (dateRange.end) {
        // Include the end date fully (end of day)
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);
        matchesDate = matchesDate && new Date(o.createdAt) <= end;
      }

      return matchesStatus && matchesSearch && matchesDate;
    });
  }, [orders, filter, search, dateRange]);

  const getStatusColor = (s: OrderStatus) => {
    switch (s) {
      case OrderStatus.RECEIVED: return 'blue';
      case OrderStatus.IN_PROGRESS: return 'yellow';
      case OrderStatus.READY: return 'green';
      case OrderStatus.DELIVERED: return 'gray';
      case OrderStatus.CANCELLED: return 'red';
      default: return 'gray';
    }
  };

  const nextStatus = (current: OrderStatus): OrderStatus | null => {
    if (current === OrderStatus.RECEIVED) return OrderStatus.IN_PROGRESS;
    if (current === OrderStatus.IN_PROGRESS) return OrderStatus.READY;
    if (current === OrderStatus.READY) return OrderStatus.DELIVERED;
    return null;
  };

  const handleOpenModal = (order: Order) => {
    setViewOrder(order);
    setIsEditing(false);
    setEditItems([]);
  };

  const handleStartEdit = () => {
    if (!viewOrder) return;
    setEditItems(JSON.parse(JSON.stringify(viewOrder.items))); // Deep copy
    setIsEditing(true);
  };

  const handleUpdateItemQty = (index: number, delta: number) => {
    const newItems = [...editItems];
    const item = newItems[index];
    const newQty = Math.max(0, item.quantity + delta);
    
    if (newQty === 0) {
      newItems.splice(index, 1);
    } else {
      newItems[index] = { ...item, quantity: newQty, totalPrice: newQty * item.unitPrice };
    }
    setEditItems(newItems);
  };

  const handleSaveEdit = () => {
    if (!viewOrder) return;
    if (editItems.length === 0) {
      if (confirm("Removing all items will delete the order. Are you sure?")) {
        deleteOrder(viewOrder.id);
        setViewOrder(null);
      }
      return;
    }
    updateOrderItems(viewOrder.id, editItems);
    setIsEditing(false);
  };

  const handleDeleteOrder = () => {
    if (!viewOrder) return;
    if (confirm("Are you sure you want to delete this order permanently? This action cannot be undone.")) {
      deleteOrder(viewOrder.id);
      setViewOrder(null);
    }
  };

  // Payment Handlers
  const handleOpenPaymentModal = () => {
    if (!viewOrder) return;
    const due = viewOrder.totalAmount - viewOrder.paidAmount;
    setPaymentAmount(due > 0 ? due.toFixed(2) : '');
    setIsPaymentModalOpen(true);
  };

  const handlePayment = (method: PaymentMethod) => {
    if (!viewOrder) return;
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    addPayment({
        orderId: viewOrder.id,
        amount,
        method,
        date: new Date().toISOString()
    });
    setIsPaymentModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-slate-800">Order Management</h1>
          <Link to="/pos">
            <Button>
              <Plus className="w-4 h-4 mr-2" /> New Order
            </Button>
          </Link>
        </div>
        
        <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col md:flex-row gap-4 items-end md:items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search Order ID or Customer..."
              className="w-full pl-10 pr-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400"><Calendar className="w-4 h-4" /></span>
              <input 
                type="date" 
                className="pl-9 pr-3 py-2 border rounded-md text-sm outline-none focus:border-blue-500 w-full"
                value={dateRange.start}
                onChange={e => setDateRange({...dateRange, start: e.target.value})}
              />
            </div>
            <span className="text-slate-400">-</span>
            <input 
              type="date" 
              className="px-3 py-2 border rounded-md text-sm outline-none focus:border-blue-500 w-full"
              value={dateRange.end}
              onChange={e => setDateRange({...dateRange, end: e.target.value})}
            />
          </div>

          <Button 
            variant="outline" 
            onClick={() => { setSearch(''); setFilter('ALL'); setDateRange({start:'', end:''}); }}
            className="whitespace-nowrap"
          >
            Clear Filters
          </Button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {(['ALL', ...Object.values(OrderStatus)] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                filter === status 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-slate-600 border hover:bg-slate-50'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b">
              <tr>
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Payment</th>
                <th className="px-6 py-4">Total</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-500">No orders found matching filters.</td></tr>
              ) : (
                filteredOrders.map(order => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium">#{order.id.toUpperCase()}</td>
                    <td className="px-6 py-4">{order.customerName}</td>
                    <td className="px-6 py-4 text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4"><Badge color={getStatusColor(order.status)}>{order.status.replace('_', ' ')}</Badge></td>
                    <td className="px-6 py-4">
                      <span className={order.paidAmount >= order.totalAmount ? 'text-green-600 font-medium' : 'text-orange-500 font-medium'}>
                        {order.paidAmount >= order.totalAmount ? 'Paid' : `Due ${settings.currency}${(order.totalAmount - order.paidAmount).toFixed(2)}`}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold">{settings.currency}{order.totalAmount.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right">
                      <Button size="sm" variant="ghost" onClick={() => handleOpenModal(order)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ORDER DETAIL MODAL */}
      {viewOrder && (
        <Modal
          isOpen={!!viewOrder}
          onClose={() => setViewOrder(null)}
          title={`Order #${viewOrder.id.toUpperCase()}`}
        >
          <div className="space-y-6 print:space-y-4">
            {/* Header Info */}
            <div className="flex justify-between items-start border-b pb-4">
              <div>
                <p className="text-sm text-slate-500">Customer</p>
                <p className="font-semibold text-lg">{viewOrder.customerName}</p>
                <p className="text-xs text-slate-400">{new Date(viewOrder.createdAt).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <Badge color={getStatusColor(viewOrder.status)}>{viewOrder.status.replace('_', ' ')}</Badge>
              </div>
            </div>

            {/* Items */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-medium">Items</h4>
                {!isEditing && viewOrder.status !== OrderStatus.CANCELLED && viewOrder.status !== OrderStatus.DELIVERED && (
                  <Button size="sm" variant="ghost" className="text-blue-600 h-8" onClick={handleStartEdit}>
                    <Edit2 className="w-3 h-3 mr-1" /> Edit Items
                  </Button>
                )}
              </div>

              <div className="bg-slate-50 rounded-lg p-3 space-y-2">
                {!isEditing ? (
                  viewOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>{item.quantity} x {item.serviceName}</span>
                      <span className="font-medium">{settings.currency}{item.totalPrice.toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  // EDIT MODE
                  <div className="space-y-3">
                    {editItems.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-sm bg-white p-2 rounded shadow-sm">
                        <div className="flex-1">
                          <p className="font-medium">{item.serviceName}</p>
                          <p className="text-xs text-slate-500">{settings.currency}{item.unitPrice.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleUpdateItemQty(idx, -1)} className="w-6 h-6 bg-slate-100 rounded hover:bg-slate-200 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                          <span className="w-6 text-center font-medium">{item.quantity}</span>
                          <button onClick={() => handleUpdateItemQty(idx, 1)} className="w-6 h-6 bg-slate-100 rounded hover:bg-slate-200 flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                        </div>
                        <div className="w-16 text-right font-medium">
                          {settings.currency}{item.totalPrice.toFixed(2)}
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-end gap-2 pt-2">
                      <Button size="sm" variant="secondary" onClick={() => setIsEditing(false)}>Cancel</Button>
                      <Button size="sm" onClick={handleSaveEdit} className="bg-green-600 hover:bg-green-700">
                        <Save className="w-3 h-3 mr-1" /> Save
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-1/2 space-y-1 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{settings.currency}{isEditing 
                    ? editItems.reduce((s, i) => s + i.totalPrice, 0).toFixed(2) 
                    : viewOrder.subtotal.toFixed(2)}
                  </span>
                </div>
                {viewOrder.discountAmount > 0 && !isEditing && (
                   <div className="flex justify-between text-green-600">
                    <span>Discount ({viewOrder.promotionCode})</span>
                    <span>-{settings.currency}{viewOrder.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {isEditing && viewOrder.promotionCode && (
                   <div className="flex justify-between text-orange-600 text-xs italic">
                    <span>*Discount will recalculate on save</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Tax ({settings.taxRate}%)</span>
                  <span>{settings.currency}{viewOrder.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg pt-2 border-t">
                  <span>Total</span>
                  <span>{settings.currency}{viewOrder.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Paid</span>
                  <span className={viewOrder.paidAmount >= viewOrder.totalAmount ? 'text-green-600' : 'text-orange-600'}>{settings.currency}{viewOrder.paidAmount.toFixed(2)}</span>
                </div>
                
                {/* Add Payment Button */}
                {!isEditing && viewOrder.status !== OrderStatus.CANCELLED && viewOrder.paidAmount < viewOrder.totalAmount && (
                   <div className="pt-2 flex justify-end">
                     <Button size="sm" onClick={handleOpenPaymentModal}>
                       <DollarSign className="w-3 h-3 mr-1" /> Add Payment
                     </Button>
                   </div>
                )}
              </div>
            </div>

            {/* Actions */}
            {!isEditing && (
              <div className="flex justify-between items-center pt-4 border-t no-print">
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="w-4 h-4 mr-2" /> Print
                  </Button>
                   <Button variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={handleDeleteOrder}>
                    <Trash2 className="w-4 h-4 mr-2" /> Delete
                  </Button>
                </div>
                
                <div className="flex gap-2">
                  {viewOrder.status !== OrderStatus.CANCELLED && viewOrder.status !== OrderStatus.DELIVERED && (
                    <>
                      <Button 
                        variant="danger" 
                        onClick={() => {
                          updateOrderStatus(viewOrder.id, OrderStatus.CANCELLED);
                          setViewOrder(prev => prev ? {...prev, status: OrderStatus.CANCELLED} : null);
                        }}
                      >
                        Cancel
                      </Button>
                      {nextStatus(viewOrder.status) && (
                        <Button onClick={() => {
                          const next = nextStatus(viewOrder.status);
                          if(next) {
                            updateOrderStatus(viewOrder.id, next);
                            setViewOrder(prev => prev ? {...prev, status: next} : null);
                          }
                        }}>
                          Mark as {nextStatus(viewOrder.status)?.replace('_', ' ')}
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Hidden Invoice Print Section */}
            <div className="hidden print-only fixed inset-0 bg-white z-[100] p-8">
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold">{settings.businessName}</h1>
                <p>Invoice #{settings.invoicePrefix}{viewOrder.id.toUpperCase()}</p>
              </div>
              <div className="mb-8">
                <p><strong>Bill To:</strong> {viewOrder.customerName}</p>
                <p><strong>Date:</strong> {new Date(viewOrder.createdAt).toLocaleDateString()}</p>
              </div>
              <table className="w-full mb-8 text-left">
                <thead>
                  <tr className="border-b">
                    <th className="py-2">Item</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Price</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {viewOrder.items.map((item, i) => (
                    <tr key={i} className="border-b">
                      <td className="py-2">{item.serviceName}</td>
                      <td className="py-2 text-right">{item.quantity}</td>
                      <td className="py-2 text-right">{settings.currency}{item.unitPrice.toFixed(2)}</td>
                      <td className="py-2 text-right">{settings.currency}{item.totalPrice.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-right space-y-1">
                <p><strong>Subtotal:</strong> {settings.currency}{viewOrder.subtotal.toFixed(2)}</p>
                {viewOrder.discountAmount > 0 && <p><strong>Discount:</strong> -{settings.currency}{viewOrder.discountAmount.toFixed(2)}</p>}
                <p><strong>Tax:</strong> {settings.currency}{viewOrder.taxAmount.toFixed(2)}</p>
                <p className="text-xl mt-2"><strong>Total:</strong> {settings.currency}{viewOrder.totalAmount.toFixed(2)}</p>
              </div>
              <div className="mt-12 text-center text-sm text-slate-500">Thank you for your business!</div>
            </div>
          </div>
        </Modal>
      )}

      {/* Payment Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Receive Payment"
      >
        <div className="space-y-4">
          <Input
            label="Amount"
            type="number"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3 mt-4">
            <Button onClick={() => handlePayment(PaymentMethod.CASH)} className="flex flex-col h-16 items-center justify-center gap-1">
              <span className="text-lg">💵</span> Cash
            </Button>
            <Button onClick={() => handlePayment(PaymentMethod.CARD)} className="flex flex-col h-16 items-center justify-center gap-1">
              <span className="text-lg">💳</span> Card
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};