import React, { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { Button, Input, Card, Modal } from '../components/Common';
import { Trash2, Plus, Save } from 'lucide-react';

export const Settings: React.FC = () => {
  const { settings, updateSettings, services, addService, updateService, deleteService } = useStore();
  
  // Local state for main settings form
  const [config, setConfig] = useState(settings);

  // Sync state if settings change (e.g. reload)
  useEffect(() => {
    setConfig(settings);
  }, [settings]);
  
  // Service modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceForm, setServiceForm] = useState({ name: '', price: '', unit: 'pc' });

  const handleSaveConfig = () => {
    updateSettings({
      ...config,
      taxRate: Number(config.taxRate)
    });
    alert('Business settings saved successfully!');
  };

  const openServiceModal = (service?: any) => {
    if (service) {
      setEditingServiceId(service.id);
      setServiceForm({ name: service.name, price: service.price.toString(), unit: service.unit });
    } else {
      setEditingServiceId(null);
      setServiceForm({ name: '', price: '', unit: 'pc' });
    }
    setIsModalOpen(true);
  };

  const handleSaveService = () => {
    const price = parseFloat(serviceForm.price);
    if (!serviceForm.name || isNaN(price)) return;

    if (editingServiceId) {
      updateService(editingServiceId, { ...serviceForm, price });
    } else {
      addService({ ...serviceForm, price });
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-800">System Settings</h1>

      {/* General Configuration */}
      <Card title="Business Profile">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input 
            label="Business Name" 
            value={config.businessName} 
            onChange={e => setConfig({...config, businessName: e.target.value})} 
          />
           <Input 
            label="Address" 
            value={config.address || ''} 
            onChange={e => setConfig({...config, address: e.target.value})} 
          />
           <Input 
            label="Phone" 
            value={config.phone || ''} 
            onChange={e => setConfig({...config, phone: e.target.value})} 
          />
          <Input 
            label="Invoice Prefix" 
            value={config.invoicePrefix} 
            onChange={e => setConfig({...config, invoicePrefix: e.target.value})} 
          />
          <Input 
            label="Currency Symbol" 
            value={config.currency} 
            onChange={e => setConfig({...config, currency: e.target.value})} 
          />
          <Input 
            label="Tax Rate (%)" 
            type="number"
            value={config.taxRate} 
            onChange={e => setConfig({...config, taxRate: Number(e.target.value)})} 
          />
           <div className="col-span-1 md:col-span-2">
            <Input 
              label="Invoice Footer Note" 
              value={config.invoiceFooter || ''} 
              onChange={e => setConfig({...config, invoiceFooter: e.target.value})} 
            />
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={handleSaveConfig} className="w-full md:w-auto">
            <Save className="w-4 h-4 mr-2" /> Save Settings
          </Button>
        </div>
      </Card>

      {/* Services Management */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 font-semibold text-lg flex justify-between items-center">
          <span>Services & Pricing</span>
          <Button size="sm" onClick={() => openServiceModal()}>
            <Plus className="w-4 h-4 mr-2" /> Add Service
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium">
              <tr>
                <th className="px-6 py-3 whitespace-nowrap">Service Name</th>
                <th className="px-6 py-3 whitespace-nowrap">Price</th>
                <th className="px-6 py-3 whitespace-nowrap">Unit</th>
                <th className="px-6 py-3 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">No services found.</td></tr>
              ) : (
                services.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium whitespace-nowrap">{s.name}</td>
                    <td className="px-6 py-3 whitespace-nowrap">{settings.currency}{s.price.toFixed(2)}</td>
                    <td className="px-6 py-3 whitespace-nowrap">{s.unit}</td>
                    <td className="px-6 py-3 text-right space-x-2 whitespace-nowrap">
                      <button onClick={() => openServiceModal(s)} className="text-blue-600 hover:underline">Edit</button>
                      <button onClick={() => deleteService(s.id)} className="text-red-600 hover:underline">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingServiceId ? "Edit Service" : "Add Service"}>
        <div className="space-y-4">
          <Input label="Name" value={serviceForm.name} onChange={e => setServiceForm({...serviceForm, name: e.target.value})} />
          <div className="flex flex-col md:flex-row gap-4">
            <Input label="Price" type="number" value={serviceForm.price} onChange={e => setServiceForm({...serviceForm, price: e.target.value})} className="flex-1" />
            <div className="w-full md:w-1/3">
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit</label>
              <select 
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                value={serviceForm.unit}
                onChange={e => setServiceForm({...serviceForm, unit: e.target.value})}
              >
                <option value="pc">Per Piece</option>
                <option value="kg">Per Kg</option>
                <option value="lb">Per Lb</option>
                <option value="load">Per Load</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveService}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};