import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Customer } from '../types';
import { Button, Input, Card, Modal } from '../components/Common';
import { Edit2, Plus, Phone, Mail, MapPin } from 'lucide-react';

export const Customers: React.FC = () => {
  const { customers, addCustomer, updateCustomer, orders, settings } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', notes: '', address: '' });

  const handleOpenModal = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setFormData({ 
        name: customer.name, 
        phone: customer.phone, 
        email: customer.email || '', 
        notes: customer.notes || '',
        address: customer.address || ''
      });
    } else {
      setEditingCustomer(null);
      setFormData({ name: '', phone: '', email: '', notes: '', address: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.phone) return;
    
    if (editingCustomer) {
      updateCustomer(editingCustomer.id, formData);
    } else {
      addCustomer(formData);
    }
    setIsModalOpen(false);
  };

  const getCustomerStats = (customerId: string) => {
    const custOrders = orders.filter(o => o.customerId === customerId);
    const totalSpent = custOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    return { count: custOrders.length, totalSpent };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
        <Button onClick={() => handleOpenModal()}><Plus className="w-4 h-4 mr-2" /> New Customer</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {customers.map(customer => {
          const stats = getCustomerStats(customer.id);
          return (
            <Card key={customer.id} className="hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{customer.name}</h3>
                  <div className="flex items-center text-sm text-slate-500 mt-1">
                    <Phone className="w-3 h-3 mr-1" /> {customer.phone}
                  </div>
                  {customer.email && (
                    <div className="flex items-center text-sm text-slate-500 mt-0.5">
                      <Mail className="w-3 h-3 mr-1" /> {customer.email}
                    </div>
                  )}
                   {customer.address && (
                    <div className="flex items-start text-sm text-slate-500 mt-1.5 pt-1.5 border-t border-slate-100">
                      <MapPin className="w-3 h-3 mr-1 mt-0.5 flex-none" /> 
                      <span className="line-clamp-2">{customer.address}</span>
                    </div>
                  )}
                </div>
                <Button size="sm" variant="ghost" onClick={() => handleOpenModal(customer)}>
                  <Edit2 className="w-4 h-4" />
                </Button>
              </div>
              <div className="pt-4 border-t flex justify-between text-sm">
                <div>
                  <p className="text-slate-500">Orders</p>
                  <p className="font-semibold">{stats.count}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-500">Total Spent</p>
                  <p className="font-semibold">{settings.currency}{stats.totalSpent.toFixed(2)}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCustomer ? "Edit Customer" : "Add Customer"}
      >
        <div className="space-y-4">
          <Input 
            label="Name" 
            value={formData.name} 
            onChange={e => setFormData({...formData, name: e.target.value})} 
          />
          <Input 
            label="Phone" 
            value={formData.phone} 
            onChange={e => setFormData({...formData, phone: e.target.value})} 
          />
          <Input 
            label="Email" 
            type="email"
            value={formData.email} 
            onChange={e => setFormData({...formData, email: e.target.value})} 
          />
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <textarea 
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              value={formData.address}
              onChange={e => setFormData({...formData, address: e.target.value})}
            />
          </div>

          <Input 
            label="Notes" 
            value={formData.notes} 
            onChange={e => setFormData({...formData, notes: e.target.value})} 
          />
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};