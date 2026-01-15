import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Promotion, PromotionStatus, PromotionType, Customer } from '../types';
import { Button, Input, Card, Modal, Badge } from '../components/Common';
import { Plus, Edit2, Trash2, Megaphone, Send, Upload, FileText, Users } from 'lucide-react';

export const Marketing: React.FC = () => {
  const { promotions, services, addPromotion, updatePromotion, deletePromotion, customers, settings } = useStore();
  const [activeTab, setActiveTab] = useState<'PROMOTIONS' | 'CAMPAIGNS'>('PROMOTIONS');
  
  // --- PROMOTION STATE ---
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoForm, setPromoForm] = useState<Partial<Promotion>>({
    name: '', code: '', description: '', type: PromotionType.PERCENTAGE, 
    value: 0, status: PromotionStatus.DRAFT, startDate: '', endDate: '', 
    applicableServiceIds: [], maxRedemptions: undefined
  });

  // --- CAMPAIGN STATE ---
  const [campaignStep, setCampaignStep] = useState(1); // 1: Audience, 2: Message, 3: Send
  const [selectedCustomers, setSelectedCustomers] = useState<Customer[]>([]);
  const [messageTemplate, setMessageTemplate] = useState('');
  const [campaignType, setCampaignType] = useState<'EMAIL' | 'SMS'>('EMAIL');
  const [isSendSuccess, setIsSendSuccess] = useState(false);

  // --- PROMOTION HANDLERS ---
  const handleOpenPromoModal = (promo?: Promotion) => {
    if (promo) {
      setEditingPromoId(promo.id);
      setPromoForm({ ...promo });
    } else {
      setEditingPromoId(null);
      // Default to 1 month validity
      const start = new Date();
      const end = new Date();
      end.setMonth(end.getMonth() + 1);
      
      setPromoForm({
        name: '', 
        code: '', 
        description: '', 
        type: PromotionType.PERCENTAGE, 
        value: 0, 
        status: PromotionStatus.DRAFT, 
        startDate: start.toISOString().split('T')[0], 
        endDate: end.toISOString().split('T')[0],
        applicableServiceIds: [],
        maxRedemptions: undefined
      });
    }
    setIsPromoModalOpen(true);
  };

  const handleSavePromo = () => {
    // Basic Validation
    if (!promoForm.name || !promoForm.code || !promoForm.value || !promoForm.startDate || !promoForm.endDate) return;
    if (new Date(promoForm.endDate!) <= new Date(promoForm.startDate!)) {
      alert("End date must be after start date");
      return;
    }

    // Check code uniqueness
    const codeExists = promotions.some(p => p.code.toLowerCase() === promoForm.code?.toLowerCase() && p.id !== editingPromoId);
    if (codeExists) {
      alert("Promotion code must be unique");
      return;
    }

    const payload = promoForm as any; // simplified for this demo context
    // Ensure numbers
    payload.value = Number(payload.value);
    if(payload.maxRedemptions) payload.maxRedemptions = Number(payload.maxRedemptions);

    if (editingPromoId) {
      updatePromotion(editingPromoId, payload);
    } else {
      addPromotion(payload);
    }
    setIsPromoModalOpen(false);
  };

  const toggleServiceSelection = (serviceId: string) => {
    const current = promoForm.applicableServiceIds || [];
    if (current.includes(serviceId)) {
      setPromoForm({ ...promoForm, applicableServiceIds: current.filter(id => id !== serviceId) });
    } else {
      setPromoForm({ ...promoForm, applicableServiceIds: [...current, serviceId] });
    }
  };

  const getStatusBadge = (status: PromotionStatus) => {
    switch (status) {
      case PromotionStatus.ACTIVE: return <Badge color="green">Active</Badge>;
      case PromotionStatus.DRAFT: return <Badge color="yellow">Draft</Badge>;
      case PromotionStatus.EXPIRED: return <Badge color="gray">Expired</Badge>;
      case PromotionStatus.DISABLED: return <Badge color="red">Disabled</Badge>;
    }
  };

  // --- CAMPAIGN HANDLERS ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Mock file upload - just select all current customers
    if (e.target.files?.length) {
      alert(`Loaded ${customers.length} customers from ${e.target.files[0].name}`);
      setSelectedCustomers(customers);
    }
  };

  const handleSendCampaign = () => {
    setIsSendSuccess(true);
    setTimeout(() => {
      setIsSendSuccess(false);
      setCampaignStep(1);
      setMessageTemplate('');
      setSelectedCustomers([]);
    }, 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Marketing & Promotions</h1>
        <div className="bg-white rounded-lg p-1 border flex">
          <button 
            onClick={() => setActiveTab('PROMOTIONS')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'PROMOTIONS' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Promotions
          </button>
          <button 
            onClick={() => setActiveTab('CAMPAIGNS')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'CAMPAIGNS' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Email / SMS Campaigns
          </button>
        </div>
      </div>

      {activeTab === 'PROMOTIONS' && (
        <>
          <div className="flex justify-end">
            <Button onClick={() => handleOpenPromoModal()}><Plus className="w-4 h-4 mr-2" /> Create Promotion</Button>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {promotions.map(promo => (
              <Card key={promo.id} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-lg">{promo.name}</span>
                    <span className="bg-slate-100 border border-slate-300 px-2 py-0.5 rounded text-xs font-mono font-medium">{promo.code}</span>
                    {getStatusBadge(promo.status)}
                  </div>
                  <p className="text-slate-600 text-sm mb-2">{promo.description}</p>
                  <div className="text-xs text-slate-500 flex gap-4 flex-wrap">
                    <span>
                      <strong>Discount:</strong> {promo.type === 'FLAT' ? `${settings.currency}${promo.value}` : `${promo.value}%`} 
                      {promo.type === 'SERVICE_BASED' && ' (Selected Services)'}
                    </span>
                    <span><strong>Valid:</strong> {new Date(promo.startDate).toLocaleDateString()} - {new Date(promo.endDate).toLocaleDateString()}</span>
                    <span><strong>Redemptions:</strong> {promo.currentRedemptions} {promo.maxRedemptions ? `/ ${promo.maxRedemptions}` : ''}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleOpenPromoModal(promo)}><Edit2 className="w-4 h-4" /></Button>
                  {promo.currentRedemptions === 0 && (
                     <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700" onClick={() => deletePromotion(promo.id)}><Trash2 className="w-4 h-4" /></Button>
                  )}
                </div>
              </Card>
            ))}
            {promotions.length === 0 && <div className="text-center py-10 text-slate-500">No promotions found.</div>}
          </div>
        </>
      )}

      {activeTab === 'CAMPAIGNS' && (
        <Card title="New Campaign" className="max-w-3xl mx-auto">
          {isSendSuccess ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Campaign Sent!</h3>
              <p className="text-slate-600 mt-2">Successfully processed {selectedCustomers.length} messages.</p>
            </div>
          ) : (
            <div>
              {/* Stepper */}
              <div className="flex items-center mb-8 border-b pb-4">
                <div className={`flex items-center ${campaignStep >= 1 ? 'text-blue-600' : 'text-slate-400'}`}>
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold mr-2 ${campaignStep >= 1 ? 'border-blue-600 bg-blue-50' : 'border-slate-300'}`}>1</div>
                  <span className="font-medium">Audience</span>
                </div>
                <div className="flex-1 h-0.5 bg-slate-200 mx-4"></div>
                <div className={`flex items-center ${campaignStep >= 2 ? 'text-blue-600' : 'text-slate-400'}`}>
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold mr-2 ${campaignStep >= 2 ? 'border-blue-600 bg-blue-50' : 'border-slate-300'}`}>2</div>
                  <span className="font-medium">Message</span>
                </div>
                <div className="flex-1 h-0.5 bg-slate-200 mx-4"></div>
                <div className={`flex items-center ${campaignStep >= 3 ? 'text-blue-600' : 'text-slate-400'}`}>
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold mr-2 ${campaignStep >= 3 ? 'border-blue-600 bg-blue-50' : 'border-slate-300'}`}>3</div>
                  <span className="font-medium">Review & Send</span>
                </div>
              </div>

              {/* Step 1: Audience */}
              {campaignStep === 1 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div 
                      className={`border rounded-lg p-4 cursor-pointer hover:bg-slate-50 transition-colors ${selectedCustomers.length === customers.length && customers.length > 0 ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-50' : ''}`}
                      onClick={() => setSelectedCustomers(customers)}
                    >
                      <Users className="w-8 h-8 text-blue-500 mb-2" />
                      <h4 className="font-semibold">All Customers</h4>
                      <p className="text-sm text-slate-500">{customers.length} recipients</p>
                    </div>
                    <div className="border rounded-lg p-4 relative overflow-hidden group">
                      <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileUpload} accept=".csv" />
                      <Upload className="w-8 h-8 text-slate-500 mb-2 group-hover:text-blue-500" />
                      <h4 className="font-semibold">Upload CSV</h4>
                      <p className="text-sm text-slate-500">Import custom list</p>
                    </div>
                  </div>
                  
                  {selectedCustomers.length > 0 && (
                    <div className="bg-slate-50 p-3 rounded text-sm text-slate-600">
                      Selected <strong>{selectedCustomers.length}</strong> recipients.
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button onClick={() => setCampaignStep(2)} disabled={selectedCustomers.length === 0}>Next Step</Button>
                  </div>
                </div>
              )}

              {/* Step 2: Message */}
              {campaignStep === 2 && (
                <div className="space-y-6">
                   <div className="flex gap-4 mb-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="ctype" checked={campaignType === 'EMAIL'} onChange={() => setCampaignType('EMAIL')} />
                      Email
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="ctype" checked={campaignType === 'SMS'} onChange={() => setCampaignType('SMS')} />
                      SMS
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Message Template</label>
                    <textarea 
                      className="w-full h-40 rounded-md border border-slate-300 p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder={`Hello {{customer_name}},\n\nUse code {{promo_code}} for a special discount!`}
                      value={messageTemplate}
                      onChange={(e) => setMessageTemplate(e.target.value)}
                    ></textarea>
                    <p className="text-xs text-slate-500 mt-2">Available variables: {'{{customer_name}}, {{promo_code}}'}</p>
                  </div>

                  <div className="flex justify-between">
                    <Button variant="secondary" onClick={() => setCampaignStep(1)}>Back</Button>
                    <Button onClick={() => setCampaignStep(3)} disabled={!messageTemplate}>Next Step</Button>
                  </div>
                </div>
              )}

              {/* Step 3: Review */}
              {campaignStep === 3 && (
                <div className="space-y-6">
                  <div className="bg-slate-50 p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4 text-slate-900">Campaign Summary</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500">Type</span>
                        <p className="font-medium">{campaignType}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Recipients</span>
                        <p className="font-medium">{selectedCustomers.length}</p>
                      </div>
                      <div className="col-span-2">
                         <span className="text-slate-500">Message Preview</span>
                         <div className="mt-1 p-3 bg-white border rounded text-slate-700 whitespace-pre-wrap">
                           {messageTemplate.replace('{{customer_name}}', 'John Doe').replace('{{promo_code}}', 'SUMMER10')}
                         </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <Button variant="secondary" onClick={() => setCampaignStep(2)}>Back</Button>
                    <Button onClick={handleSendCampaign} className="bg-green-600 hover:bg-green-700">Send Campaign</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* CREATE/EDIT PROMOTION MODAL */}
      <Modal 
        isOpen={isPromoModalOpen} 
        onClose={() => setIsPromoModalOpen(false)} 
        title={editingPromoId ? "Edit Promotion" : "Create Promotion"}
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto p-1">
          <Input 
            label="Promotion Name" 
            value={promoForm.name} 
            onChange={e => setPromoForm({...promoForm, name: e.target.value})} 
            placeholder="e.g. Summer Sale"
          />
          
          <Input 
            label="Promo Code" 
            value={promoForm.code} 
            onChange={e => setPromoForm({...promoForm, code: e.target.value.toUpperCase()})} 
            placeholder="e.g. SUMMER10"
          />
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <select 
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                value={promoForm.type}
                onChange={e => setPromoForm({...promoForm, type: e.target.value as PromotionType})}
              >
                <option value={PromotionType.PERCENTAGE}>Percentage (%)</option>
                <option value={PromotionType.FLAT}>Flat Amount ({settings.currency})</option>
                <option value={PromotionType.SERVICE_BASED}>Service Based (%)</option>
              </select>
            </div>
            <Input 
              label="Discount Value" 
              type="number"
              value={promoForm.value} 
              onChange={e => setPromoForm({...promoForm, value: parseFloat(e.target.value)})} 
            />
          </div>

          {promoForm.type === PromotionType.SERVICE_BASED && (
             <div className="border rounded-md p-3 bg-slate-50">
               <label className="block text-sm font-medium text-slate-700 mb-2">Applicable Services</label>
               <div className="max-h-32 overflow-y-auto space-y-2">
                 {services.map(svc => (
                   <label key={svc.id} className="flex items-center space-x-2 text-sm">
                     <input 
                       type="checkbox" 
                       checked={promoForm.applicableServiceIds?.includes(svc.id)}
                       onChange={() => toggleServiceSelection(svc.id)}
                       className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                     />
                     <span>{svc.name}</span>
                   </label>
                 ))}
               </div>
               {(!promoForm.applicableServiceIds || promoForm.applicableServiceIds.length === 0) && (
                 <p className="text-xs text-red-500 mt-1">Select at least one service.</p>
               )}
             </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="Start Date" 
              type="date"
              value={promoForm.startDate?.split('T')[0]} 
              onChange={e => setPromoForm({...promoForm, startDate: e.target.value})} 
            />
            <Input 
              label="End Date" 
              type="date"
              value={promoForm.endDate?.split('T')[0]} 
              onChange={e => setPromoForm({...promoForm, endDate: e.target.value})} 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select 
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                value={promoForm.status}
                onChange={e => setPromoForm({...promoForm, status: e.target.value as PromotionStatus})}
              >
                <option value={PromotionStatus.DRAFT}>Draft</option>
                <option value={PromotionStatus.ACTIVE}>Active</option>
                <option value={PromotionStatus.DISABLED}>Disabled</option>
              </select>
            </div>
             <Input 
              label="Max Redemptions (Optional)" 
              type="number"
              value={promoForm.maxRedemptions || ''} 
              onChange={e => setPromoForm({...promoForm, maxRedemptions: e.target.value ? parseInt(e.target.value) : undefined})} 
              placeholder="Unlimited"
            />
          </div>
          
          <Input 
            label="Description" 
            value={promoForm.description} 
            onChange={e => setPromoForm({...promoForm, description: e.target.value})} 
          />

          <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
            <Button variant="secondary" onClick={() => setIsPromoModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePromo}>Save Promotion</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};