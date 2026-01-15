import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { UserRole } from '../types';
import { 
  LayoutDashboard, ShoppingCart, Users, UserCog, DollarSign, 
  Settings, LogOut, Menu, X, ClipboardList, PieChart, Megaphone
} from 'lucide-react';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout, settings } = useStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { name: 'POS', path: '/pos', icon: ShoppingCart, roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF] },
    { name: 'Orders', path: '/orders', icon: ClipboardList, roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF] },
    { name: 'Customers', path: '/customers', icon: Users, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { name: 'Marketing', path: '/marketing', icon: Megaphone, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { name: 'Employees', path: '/employees', icon: UserCog, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { name: 'Expenses', path: '/expenses', icon: DollarSign, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { name: 'Reports', path: '/reports', icon: PieChart, roles: [UserRole.ADMIN, UserRole.MANAGER] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: [UserRole.ADMIN] },
  ];

  const filteredNav = navItems.filter(item => currentUser && item.roles.includes(currentUser.role));

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-200 ease-in-out lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        no-print
      `}>
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <div className="font-bold text-xl tracking-tight">{settings.businessName}</div>
        </div>
        <nav className="p-4 space-y-1">
          {filteredNav.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors
                ${isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}
              `}
            >
              <item.icon className="w-5 h-5 mr-3" />
              {item.name}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 w-full p-4 border-t border-slate-800">
          <div className="flex items-center mb-4 px-4">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-sm font-bold">
              {currentUser?.name.charAt(0)}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-white">{currentUser?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{currentUser?.role.toLowerCase()}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 mr-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-16 bg-white border-b flex items-center px-4 justify-between no-print z-30 relative">
          <button onClick={() => setIsSidebarOpen(true)} className="text-slate-600">
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-semibold text-slate-800">{settings.businessName}</span>
          <div className="w-6" /> 
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-8 relative z-0">
          {children}
        </main>
      </div>
    </div>
  );
};