import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { POS } from './pages/POS';
import { Orders } from './pages/Orders';
import { Customers } from './pages/Customers';
import { Employees } from './pages/Employees';
import { Expenses } from './pages/Expenses';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Marketing } from './pages/Marketing';
import { UserRole } from './types';

// Protected Route Guard
const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: UserRole[] }> = ({ children, allowedRoles }) => {
  const { currentUser } = useStore();
  
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }

  return <Layout>{children}</Layout>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route path="/" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}><Dashboard /></ProtectedRoute>} />
      <Route path="/pos" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF]}><POS /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF]}><Orders /></ProtectedRoute>} />
      
      <Route path="/customers" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}><Customers /></ProtectedRoute>} />
      <Route path="/employees" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}><Employees /></ProtectedRoute>} />
      <Route path="/expenses" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}><Expenses /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}><Reports /></ProtectedRoute>} />
      
      <Route path="/marketing" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.MANAGER]}><Marketing /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><Settings /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <StoreProvider>
      <Router>
        <AppRoutes />
      </Router>
    </StoreProvider>
  );
};

export default App;