import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { Customer, OrderItem, OrderStatus, PaymentMethod, Promotion } from '../types';
import { Button, Input, Modal, Badge } from '../components/Common';
import { Search, Plus, Trash2, ShoppingCart, UserPlus, Tag, X, Save, Minus, PackagePlus, MapPin, Phone, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const POS: React.FC = () => {
  const { services, customers, addOrder, addCustomer, settings, addPayment, validatePromotion } = useStore();
  const navigate = useNavigate();

  // State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '', address: '' });
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  
  // Dropdown States
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState(false);
  const serviceDropdownRef = useRef<HTMLDivElement>(null);
  const customerDropdownRef = useRef<HTMLDivElement>(null);

  // Manual Service State
  const [isManualServiceModalOpen, setIsManualServiceModalOpen] = useState(false);
  const [manualService, setManualService] = useState({ name: '', price: '', quantity: '1' });

  // Promo State
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number; promo: Promotion } | null>(null);
  const [promoError, setPromoError] = useState('');

  // Handle click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(event.target as Node)) {
        setIsServiceDropdownOpen(false);
      }
      // Customer dropdown is handled via local logic inside the render usually, but let's ensure it closes if needed
      // Logic for customer dropdown is currently inline with conditional rendering based on search term
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  
  // Re-validate promo if cart changes
  useEffect(() => {
    if (appliedPromo) {
      const result = validatePromotion(appliedPromo.code, subtotal, cart);
      
      if (result.valid && result.promotion) {
        if (Math.abs(appliedPromo.discount - result.discountAmount) > 0.001) {
          setAppliedPromo({ code: appliedPromo.code, discount: result.discountAmount, promo: result.promotion });
        }
      } else {
        if (subtotal === 0) {
           setAppliedPromo(null);
        } else {
           if (Math.abs(appliedPromo.discount - result.discountAmount) > 0.001) {
              setAppliedPromo({ ...appliedPromo, discount: result.discountAmount }); 
           }
        }
      }
    }
  }, [cart, subtotal, appliedPromo, validatePromotion]);

  const discountAmount = appliedPromo ? appliedPromo.discount : 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxableAmount * settings.taxRate) / 100;
  const totalAmount = taxableAmount + taxAmount;

  // Filtered Services
  const filteredServices = services.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filtered Customers
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
    c.phone.includes(customerSearch)
  ).slice(0, 5);

  const addToCart = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if (!service) return;

    const existing = cart.find(item => item.serviceId === serviceId);
    if (existing) {
      setCart(cart.map(item => 
        item.serviceId === serviceId 
          ? { ...item, quantity: item.quantity + 1, totalPrice: (item.quantity + 1) * item.unitPrice } 
          : item
      ));
    } else {
      setCart([...cart, { 
        serviceId: service.id, 
        serviceName: service.name, 
        quantity: 1, 
        unitPrice: service.price, 
        totalPrice: service.price 
      }]);
    }
    // Clear search after adding to allow fresh search
    setSearchTerm('');
    // Optionally keep focus? For now let's just clear
    setIsServiceDropdownOpen(false); 
  };

  const handleAddManualService = () => {
    if (!manualService.name || !manualService.price) return;
    const price = parseFloat(manualService.price);
    const qty = parseInt(manualService.quantity) || 1;
    
    if (isNaN(price) || price < 0 || qty < 1) return;

    const newItem: OrderItem = {
        serviceId: `manual-${Date.now()}`,
        serviceName: manualService.name,
        quantity: qty,
        unitPrice: price,
        totalPrice: price * qty,
        isManual: true
    };

    setCart([...cart, newItem]);
    setIsManualServiceModalOpen(false);
    setManualService({ name: '', price: '', quantity: '1' });
  };

  const updateQuantity = (serviceId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.serviceId === serviceId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty, totalPrice: newQty * item.unitPrice };
      }
      return item;
    }));
  };

  const removeFromCart = (serviceId: string) => {
    setCart(cart.filter(item => item.serviceId !== serviceId));
  };

  const handleApplyPromo = () => {
    setPromoError('');
    const result = validatePromotion(promoCode, subtotal, cart);
    if (result.valid && result.promotion) {
      setAppliedPromo({
        code: result.promotion.code,
        discount: result.discountAmount,
        promo: result.promotion
      });
      setPromoCode('');
    } else {
      setPromoError(result.error || 'Invalid promotion');
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoError('');
  };

  const handleCreateCustomer = () => {
    if (!newCustomer.name || !newCustomer.phone) return;
    const id = addCustomer(newCustomer);
    const created = customers.find(c => c.id === id); 
    if (created) setSelectedCustomer(created); 
    else setSelectedCustomer({ ...newCustomer, id, createdAt: new Date().toISOString() });
    
    setIsCustomerModalOpen(false);
    setNewCustomer({ name: '', phone: '', email: '', address: '' });
    setCustomerSearch('');
  };

  const handleCheckout = () => {
    if (!selectedCustomer || cart.length === 0) return;
    setIsPaymentModalOpen(true);
    setPaymentAmount(totalAmount.toFixed(2));
  };

  const handleSaveOrder = () => {
    if (!selectedCustomer || cart.length === 0) return;

    const orderId = addOrder({
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      status: OrderStatus.RECEIVED,
      items: cart,
      subtotal,
      taxAmount,
      discountAmount,
      promotionId: appliedPromo?.promo.id,
      promotionCode: appliedPromo?.code,
      totalAmount,
      paidAmount: 0 
    });

    setCart([]);
    setSelectedCustomer(null);
    setAppliedPromo(null);
    navigate('/orders', { state: { openOrderId: orderId } });
  };

  const confirmOrder = (method: PaymentMethod) => {
    if (!selectedCustomer) return;
    
    const orderId = addOrder({
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      status: OrderStatus.RECEIVED,
      items: cart,
      subtotal,
      taxAmount,
      discountAmount,
      promotionId: appliedPromo?.promo.id,
      promotionCode: appliedPromo?.code,
      totalAmount,
      paidAmount: 0 
    });

    const amount = parseFloat(paymentAmount);
    if (amount > 0) {
      addPayment({
        orderId,
        amount,
        method,
        date: new Date().toISOString(),
      });
    }

    setCart([]);
    setSelectedCustomer(null);
    setAppliedPromo(null);
    setIsPaymentModalOpen(false);
    navigate('/orders', { state: { openOrderId: orderId } });
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100dvh-4rem)] bg-slate-100 lg:-m-8 -m-4 overflow-hidden">
      
      {/* LEFT PANEL: Inputs (Fixed width Desktop / Auto height Mobile) */}
      <div className="w-full lg:w-96 flex-none flex flex-col bg-white border-r border-slate-200 z-10 shadow-md">
        
        {/* Customer Section */}
        <div className="p-3 lg:p-4 border-b border-slate-100 bg-white z-20" ref={customerDropdownRef}>
          {!selectedCustomer ? (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search Customer..."
                  className="w-full pl-9 pr-4 py-2 text-sm border rounded-md focus:ring-2 focus:ring-blue-500 outline-none"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
                {customerSearch && (
                  <div className="absolute top-full left-0 right-0 bg-white border mt-1 rounded-md shadow-lg z-50 max-h-64 overflow-y-auto">
                    {filteredCustomers.map(c => (
                      <div 
                        key={c.id} 
                        className="p-3 hover:bg-slate-50 cursor-pointer border-b last:border-0"
                        onClick={() => { setSelectedCustomer(c); setCustomerSearch(''); }}
                      >
                        <p className="font-medium text-sm text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">{c.phone}</p>
                      </div>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <div className="p-3 text-slate-500 text-xs">No customers found.</div>
                    )}
                  </div>
                )}
              </div>
              <Button onClick={() => setIsCustomerModalOpen(true)} variant="secondary" className="px-3">
                <UserPlus className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-100 flex justify-between items-start group">
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-none">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-blue-900 leading-tight">{selectedCustomer.name}</h3>
                  <div className="flex items-center text-blue-700 text-xs mt-1">
                    <Phone className="w-3 h-3 mr-1" /> {selectedCustomer.phone}
                  </div>
                  {selectedCustomer.address && (
                    <div className="flex items-start text-blue-600 text-xs mt-1">
                      <MapPin className="w-3 h-3 mr-1 mt-0.5 flex-none" />
                      <span className="line-clamp-1">{selectedCustomer.address}</span>
                    </div>
                  )}
                </div>
              </div>
              <button 
                onClick={() => setSelectedCustomer(null)} 
                className="text-blue-400 hover:text-blue-700 p-1"
                title="Change Customer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Service Search Dropdown Section */}
        <div className="p-3 lg:p-4 bg-white border-b border-slate-200 z-10" ref={serviceDropdownRef}>
            <div className="relative mb-3">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input 
                    type="text"
                    placeholder="Search & Add Services..." 
                    value={searchTerm}
                    onChange={e => { setSearchTerm(e.target.value); setIsServiceDropdownOpen(true); }}
                    onFocus={() => setIsServiceDropdownOpen(true)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-md outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-colors"
                />
                
                {/* Dropdown Results */}
                {isServiceDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-[60vh] lg:max-h-[500px] overflow-y-auto z-50 divide-y divide-slate-100">
                        {filteredServices.length === 0 ? (
                            <div className="p-4 text-center text-slate-500 text-sm">No services found</div>
                        ) : (
                            filteredServices.map(service => (
                                <div 
                                    key={service.id}
                                    onClick={() => addToCart(service.id)}
                                    className="p-3 hover:bg-blue-50 cursor-pointer flex justify-between items-center group transition-colors"
                                >
                                    <div>
                                        <p className="font-medium text-slate-900 text-sm">{service.name}</p>
                                        <p className="text-xs text-slate-500 capitalize">{service.unit}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-semibold text-slate-700 text-sm">{settings.currency}{service.price.toFixed(2)}</span>
                                        <Plus className="w-4 h-4 text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
            
            <Button variant="outline" onClick={() => setIsManualServiceModalOpen(true)} className="w-full justify-center border-dashed border-slate-300 text-slate-600 hover:text-blue-600 hover:border-blue-300 text-sm h-9">
                <PackagePlus className="w-4 h-4 mr-2" /> Custom Item
            </Button>
        </div>
      </div>

      {/* RIGHT PANEL: Cart (Takes remaining space) */}
      <div className="flex-1 flex flex-col bg-slate-50 h-full relative z-0 min-h-0 shadow-inner">
        
        {/* Cart Header */}
        <div className="px-4 py-3 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between flex-none">
          <div className="flex items-center gap-2">
            <div className="bg-blue-100 p-1.5 rounded text-blue-700">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <h2 className="font-semibold text-slate-800">Current Order</h2>
          </div>
          <Badge color="blue">{cart.reduce((a,c) => a+c.quantity, 0)} Items</Badge>
        </div>

        {/* Cart List */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-100/50">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart className="w-16 h-16 mb-4 opacity-20" />
              <p className="font-medium text-lg">Cart is empty</p>
              <p className="text-sm mt-1">Search for items on the left or top to add</p>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Desktop Headers */}
              <div className="hidden lg:grid grid-cols-12 gap-4 text-xs font-semibold text-slate-500 px-4 pb-1">
                <div className="col-span-5">ITEM</div>
                <div className="col-span-3 text-center">QTY</div>
                <div className="col-span-3 text-right">TOTAL</div>
                <div className="col-span-1"></div>
              </div>
              
              {cart.map(item => (
                <div key={item.serviceId} className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm flex flex-col lg:grid lg:grid-cols-12 lg:gap-4 lg:items-center animate-in fade-in slide-in-from-bottom-1 duration-200">
                  
                  {/* Name & Unit Price */}
                  <div className="lg:col-span-5 mb-2 lg:mb-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-slate-900 text-sm line-clamp-1">{item.serviceName}</p>
                      {item.isManual && <span className="text-[10px] bg-amber-100 text-amber-700 px-1 rounded border border-amber-200">Manual</span>}
                    </div>
                    <p className="text-xs text-slate-500">{settings.currency}{item.unitPrice.toFixed(2)} / unit</p>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="lg:col-span-3 flex items-center justify-between lg:justify-center bg-slate-50 rounded-md border border-slate-200 p-1 mb-2 lg:mb-0">
                     <button 
                       onClick={() => updateQuantity(item.serviceId, -1)}
                       className="w-8 h-8 flex items-center justify-center bg-white rounded shadow-sm hover:bg-slate-100 text-slate-600"
                     >
                       <Minus className="w-3 h-3" />
                     </button>
                     <span className="font-semibold text-sm w-10 text-center">{item.quantity}</span>
                     <button 
                       onClick={() => updateQuantity(item.serviceId, 1)}
                       className="w-8 h-8 flex items-center justify-center bg-white rounded shadow-sm hover:bg-slate-100 text-slate-600"
                     >
                       <Plus className="w-3 h-3" />
                     </button>
                  </div>

                  {/* Total & Remove (Mobile Row) */}
                  <div className="flex justify-between items-center lg:col-span-4 lg:contents">
                    <div className="lg:col-span-3 text-right font-bold text-slate-800 text-sm">
                       {settings.currency}{item.totalPrice.toFixed(2)}
                    </div>
                    <div className="lg:col-span-1 text-right">
                      <button onClick={() => removeFromCart(item.serviceId)} className="text-slate-300 hover:text-red-500 p-2 lg:p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Footer */}
        <div className="bg-white border-t border-slate-200 p-4 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] flex-none z-20">
          
          {/* Promo Section */}
          <div className="mb-4">
             {appliedPromo ? (
              <div className="flex items-center justify-between bg-green-50 text-green-700 px-3 py-2 rounded-md border border-green-200 text-sm">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  <span className="font-medium">{appliedPromo.code} applied</span>
                </div>
                <button onClick={handleRemovePromo} className="text-green-600 hover:text-green-800"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <div className="relative">
                 <input 
                  className="w-full pl-8 pr-16 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm outline-none focus:border-blue-500 transition-colors"
                  placeholder="Promo Code"
                  value={promoCode}
                  onChange={e => setPromoCode(e.target.value.toUpperCase())}
                />
                <Tag className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <button 
                  onClick={handleApplyPromo}
                  disabled={!promoCode || cart.length === 0}
                  className="absolute right-1 top-1 bottom-1 px-3 bg-white text-blue-600 text-xs font-medium rounded border border-slate-200 hover:bg-blue-50 disabled:opacity-50 disabled:bg-transparent"
                >
                  APPLY
                </button>
              </div>
            )}
             {promoError && <p className="text-xs text-red-500 mt-1 ml-1">{promoError}</p>}
          </div>

          {/* Totals */}
          <div className="space-y-1 mb-4 text-sm">
             <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{settings.currency}{subtotal.toFixed(2)}</span>
             </div>
             {discountAmount > 0 && (
               <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-{settings.currency}{discountAmount.toFixed(2)}</span>
               </div>
             )}
             <div className="flex justify-between text-slate-500">
                <span>Tax ({settings.taxRate}%)</span>
                <span>{settings.currency}{taxAmount.toFixed(2)}</span>
             </div>
             <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-dashed">
                <span>Total</span>
                <span>{settings.currency}{totalAmount.toFixed(2)}</span>
             </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
             <Button 
               variant="secondary" 
               className="w-full border-slate-300 h-12" 
               disabled={cart.length === 0 || !selectedCustomer}
               onClick={handleSaveOrder}
             >
               Save Order
             </Button>
             <Button 
               className="w-full bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-200 h-12" 
               disabled={cart.length === 0 || !selectedCustomer}
               onClick={handleCheckout}
             >
               Pay Now
             </Button>
          </div>
        </div>
      </div>

      {/* MODALS */}
      
      {/* Create Customer */}
      <Modal 
        isOpen={isCustomerModalOpen} 
        onClose={() => setIsCustomerModalOpen(false)} 
        title="Add New Customer"
      >
        <div className="space-y-4">
          <Input 
            label="Full Name" 
            value={newCustomer.name} 
            onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} 
          />
          <Input 
            label="Phone Number" 
            value={newCustomer.phone} 
            onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} 
          />
           <Input 
            label="Email (Optional)" 
            type="email"
            value={newCustomer.email} 
            onChange={e => setNewCustomer({...newCustomer, email: e.target.value})} 
          />
           <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address (Optional)</label>
            <textarea 
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={2}
              value={newCustomer.address}
              onChange={e => setNewCustomer({...newCustomer, address: e.target.value})}
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setIsCustomerModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateCustomer}>Save Customer</Button>
          </div>
        </div>
      </Modal>

      {/* Manual Service */}
      <Modal
        isOpen={isManualServiceModalOpen}
        onClose={() => setIsManualServiceModalOpen(false)}
        title="Add Manual Service"
      >
        <div className="space-y-4">
          <Input 
            label="Service Name" 
            value={manualService.name} 
            onChange={e => setManualService({...manualService, name: e.target.value})} 
            placeholder="e.g. Stain Removal"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="Price" 
              type="number"
              value={manualService.price} 
              onChange={e => setManualService({...manualService, price: e.target.value})} 
              placeholder="0.00"
            />
            <Input 
              label="Quantity" 
              type="number"
              value={manualService.quantity} 
              onChange={e => setManualService({...manualService, quantity: e.target.value})} 
              placeholder="1"
            />
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="secondary" onClick={() => setIsManualServiceModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAddManualService} disabled={!manualService.name || !manualService.price}>Add to Cart</Button>
          </div>
        </div>
      </Modal>

      {/* Payment */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Complete Payment"
      >
        <div className="space-y-4">
          <div className="bg-slate-50 p-6 rounded-lg text-center border border-slate-100">
            <p className="text-sm text-slate-500 font-medium uppercase tracking-wide">Total Due</p>
            <p className="text-4xl font-bold text-slate-900 mt-2">{settings.currency}{totalAmount.toFixed(2)}</p>
          </div>
          
          <Input
            label="Amount to Pay Now"
            type="number"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3 mt-4">
            <Button onClick={() => confirmOrder(PaymentMethod.CASH)} className="flex flex-col h-20 items-center justify-center gap-1 border-2 border-transparent hover:border-blue-200">
              <span className="text-2xl">💵</span> 
              <span className="font-semibold">Cash</span>
            </Button>
            <Button onClick={() => confirmOrder(PaymentMethod.CARD)} className="flex flex-col h-20 items-center justify-center gap-1 border-2 border-transparent hover:border-blue-200">
              <span className="text-2xl">💳</span> 
              <span className="font-semibold">Card</span>
            </Button>
            <Button variant="secondary" onClick={() => confirmOrder(PaymentMethod.MANUAL)} className="col-span-2 h-12">
              Mark as Unpaid / Invoice
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};