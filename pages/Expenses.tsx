import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Expense } from '../types';
import { Button, Input, Card, Modal } from '../components/Common';
import { Plus, Edit2 } from 'lucide-react';

export const Expenses: React.FC = () => {
  const { expenses, addExpense, updateExpense, settings, currentUser } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ category: 'Supplies', amount: '', notes: '', date: '' });

  const categories = ['Supplies', 'Utilities', 'Rent', 'Maintenance', 'Salaries', 'Other'];

  const handleOpenModal = (expense?: Expense) => {
    if (expense) {
      setEditingExpenseId(expense.id);
      setFormData({
        category: expense.category,
        amount: expense.amount.toString(),
        notes: expense.notes || '',
        date: expense.date.split('T')[0]
      });
    } else {
      setEditingExpenseId(null);
      setFormData({ 
        category: 'Supplies', 
        amount: '', 
        notes: '', 
        date: new Date().toISOString().split('T')[0] 
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.amount || !formData.date) return;
    
    const payload = {
        category: formData.category,
        amount: parseFloat(formData.amount),
        notes: formData.notes,
        date: new Date(formData.date).toISOString()
    };

    if (editingExpenseId) {
        updateExpense(editingExpenseId, payload);
    } else {
        addExpense({
            ...payload,
            createdBy: currentUser?.name || 'Unknown'
        });
    }

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Expenses</h1>
        <Button onClick={() => handleOpenModal()}><Plus className="w-4 h-4 mr-2" /> Add Expense</Button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b">
                <tr>
                <th className="px-6 py-4 whitespace-nowrap">Date</th>
                <th className="px-6 py-4 whitespace-nowrap">Category</th>
                <th className="px-6 py-4 whitespace-nowrap">Notes</th>
                <th className="px-6 py-4 whitespace-nowrap">Amount</th>
                <th className="px-6 py-4 whitespace-nowrap">By</th>
                <th className="px-6 py-4 whitespace-nowrap text-right">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {expenses.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">No expenses recorded.</td></tr>
                ) : (
                expenses.map(expense => (
                    <tr key={expense.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap">{new Date(expense.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-medium whitespace-nowrap">{expense.category}</td>
                    <td className="px-6 py-4 text-slate-500 italic whitespace-nowrap">{expense.notes || '-'}</td>
                    <td className="px-6 py-4 font-bold text-red-600 whitespace-nowrap">-{settings.currency}{expense.amount.toFixed(2)}</td>
                    <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">{expense.createdBy}</td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                        <Button size="sm" variant="ghost" onClick={() => handleOpenModal(expense)}>
                            <Edit2 className="w-4 h-4" />
                        </Button>
                    </td>
                    </tr>
                ))
                )}
            </tbody>
            </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingExpenseId ? "Edit Expense" : "Record Expense"}>
        <div className="space-y-4">
          <Input 
            label="Date" 
            type="date"
            value={formData.date} 
            onChange={e => setFormData({...formData, date: e.target.value})} 
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <select 
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.category}
              onChange={e => setFormData({...formData, category: e.target.value})}
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <Input 
            label="Amount" 
            type="number" 
            value={formData.amount} 
            onChange={e => setFormData({...formData, amount: e.target.value})} 
          />
          <Input 
            label="Notes" 
            value={formData.notes} 
            onChange={e => setFormData({...formData, notes: e.target.value})} 
          />
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit}>Save Expense</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};