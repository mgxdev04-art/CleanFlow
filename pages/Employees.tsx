import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { User, UserRole } from '../types';
import { Button, Input, Card, Modal, Badge } from '../components/Common';
import { Plus, User as UserIcon } from 'lucide-react';

export const Employees: React.FC = () => {
  const { users, addUser, updateUser, currentUser } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: UserRole.STAFF });

  // Only Admin can see this page technically, but Manager also has access per requirements.
  const canManage = currentUser?.role === UserRole.ADMIN || currentUser?.role === UserRole.MANAGER;

  const handleSubmit = () => {
    addUser({
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: formData.role,
      isActive: true
    });
    setIsModalOpen(false);
    setFormData({ name: '', email: '', password: '', role: UserRole.STAFF });
  };

  const toggleStatus = (id: string, currentStatus: boolean) => {
    updateUser(id, { isActive: !currentStatus });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Team Members</h1>
        {canManage && (
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Employee
          </Button>
        )}
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 font-medium border-b">
            <tr>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium flex items-center">
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center mr-3">
                    <UserIcon className="w-4 h-4 text-slate-500" />
                  </div>
                  {user.name}
                </td>
                <td className="px-6 py-4">{user.email}</td>
                <td className="px-6 py-4"><Badge color="blue">{user.role}</Badge></td>
                <td className="px-6 py-4">
                  <Badge color={user.isActive ? 'green' : 'red'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-right">
                  {canManage && user.id !== currentUser?.id && (
                    <button 
                      onClick={() => toggleStatus(user.id, user.isActive)}
                      className={`text-xs font-medium ${user.isActive ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800'}`}
                    >
                      {user.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Employee">
        <div className="space-y-4">
          <Input label="Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <Input label="Email" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          <Input label="Password" type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <select 
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.role}
              onChange={e => setFormData({...formData, role: e.target.value as UserRole})}
            >
              <option value={UserRole.STAFF}>Staff</option>
              <option value={UserRole.MANAGER}>Manager</option>
              <option value={UserRole.ADMIN}>Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit}>Create User</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};