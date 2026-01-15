import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { 
  User, UserRole, Customer, ServiceItem, Order, Expense, Payment, AppSettings, StoreData,
  OrderStatus, PaymentMethod, Promotion, PromotionType, PromotionStatus, OrderItem, Business
} from '../types';

// --- MOCK INITIAL DATA FOR MULTI-TENANCY ---

const BUSINESS_1_ID = 'b1';
const BUSINESS_2_ID = 'b2';

const INITIAL_BUSINESSES: Business[] = [
  {
    id: BUSINESS_1_ID,
    name: "CleanFlow Laundry",
    address: "123 Main St, Cityville",
    phone: "555-0100",
    currency: "$",
    taxRate: 10,
    invoicePrefix: "CF-",
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: BUSINESS_2_ID,
    name: "City Wash & Go",
    address: "456 Downtown Ave, Metro City",
    phone: "555-0200",
    currency: "€",
    taxRate: 20,
    invoicePrefix: "CW-",
    isActive: true,
    createdAt: new Date().toISOString()
  }
];

const INITIAL_USERS: User[] = [
  // Business 1 Users
  { id: '1', businessId: BUSINESS_1_ID, name: 'Admin User', email: 'admin@cleanflow.com', role: UserRole.ADMIN, isActive: true, password: 'password' },
  { id: '2', businessId: BUSINESS_1_ID, name: 'Manager Mike', email: 'manager@cleanflow.com', role: UserRole.MANAGER, isActive: true, password: 'password' },
  { id: '3', businessId: BUSINESS_1_ID, name: 'Staff Sarah', email: 'staff@cleanflow.com', role: UserRole.STAFF, isActive: true, password: 'password' },
  
  // Business 2 Users (Totally separate)
  { id: '4', businessId: BUSINESS_2_ID, name: 'Owner Bob', email: 'bob@citywash.com', role: UserRole.ADMIN, isActive: true, password: 'password' },
];

const INITIAL_SERVICES: ServiceItem[] = [
  // Business 1 Services
  { id: 's1', businessId: BUSINESS_1_ID, name: 'Wash & Fold', price: 1.50, unit: 'kg' },
  { id: 's2', businessId: BUSINESS_1_ID, name: 'Dry Cleaning (Suit)', price: 12.00, unit: 'pc' },
  { id: 's3', businessId: BUSINESS_1_ID, name: 'Comforter / Duvet', price: 20.00, unit: 'pc' },

  // Business 2 Services
  { id: 's4', businessId: BUSINESS_2_ID, name: 'Basic Wash', price: 2.00, unit: 'kg' },
  { id: 's5', businessId: BUSINESS_2_ID, name: 'Premium Wash', price: 3.50, unit: 'kg' },
  { id: 's6', businessId: BUSINESS_2_ID, name: 'Ironing Only', price: 1.00, unit: 'pc' },
];

const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'c1', businessId: BUSINESS_1_ID, name: 'John Doe', phone: '555-0101', email: 'john@example.com', createdAt: new Date().toISOString() },
  { id: 'c2', businessId: BUSINESS_2_ID, name: 'Alice Walker', phone: '555-0999', createdAt: new Date().toISOString() },
];

const INITIAL_PROMOTIONS: Promotion[] = [
  {
    id: 'p1',
    businessId: BUSINESS_1_ID,
    name: 'Summer Sale',
    code: 'SUMMER10',
    description: '10% off on all orders',
    type: PromotionType.PERCENTAGE,
    value: 10,
    startDate: new Date().toISOString(),
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
    currentRedemptions: 5,
    status: PromotionStatus.ACTIVE
  }
];

interface StoreContextType {
  // Auth
  currentUser: User | null;
  login: (email: string, pass: string) => boolean;
  logout: () => void;
  
  // Scoped Data (Filtered for current tenant)
  users: User[];
  customers: Customer[];
  services: ServiceItem[];
  orders: Order[];
  expenses: Expense[];
  payments: Payment[];
  promotions: Promotion[];
  settings: AppSettings; // Derived from Business

  // Actions
  addUser: (u: Omit<User, 'id' | 'businessId'>) => void;
  updateUser: (id: string, u: Partial<User>) => void;
  addCustomer: (c: Omit<Customer, 'id' | 'createdAt' | 'businessId'>) => string;
  updateCustomer: (id: string, c: Partial<Customer>) => void;
  addOrder: (o: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'businessId'>) => string;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  updateOrderItems: (orderId: string, items: OrderItem[]) => void;
  deleteOrder: (id: string) => void;
  addPayment: (p: Omit<Payment, 'id' | 'businessId'>) => void;
  addExpense: (e: Omit<Expense, 'id' | 'businessId'>) => void;
  updateExpense: (id: string, e: Partial<Expense>) => void; // Added updateExpense
  updateSettings: (s: Partial<AppSettings>) => void;
  updateService: (id: string, s: Partial<ServiceItem>) => void;
  addService: (s: Omit<ServiceItem, 'id' | 'businessId'>) => void;
  deleteService: (id: string) => void;
  
  // Marketing Actions
  addPromotion: (p: Omit<Promotion, 'id' | 'currentRedemptions' | 'businessId'>) => void;
  updatePromotion: (id: string, p: Partial<Promotion>) => void;
  deletePromotion: (id: string) => void;
  validatePromotion: (code: string, subtotal: number, items: { serviceId: string, totalPrice: number }[]) => { valid: boolean; discountAmount: number; promotion?: Promotion; error?: string };
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // --- STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // The Data Store holds ALL data for ALL businesses
  const [data, setData] = useState<StoreData>(() => {
    const saved = localStorage.getItem('cleanflow_data');
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      businesses: INITIAL_BUSINESSES,
      users: INITIAL_USERS,
      customers: INITIAL_CUSTOMERS,
      services: INITIAL_SERVICES,
      orders: [],
      expenses: [],
      payments: [],
      promotions: INITIAL_PROMOTIONS
    };
  });

  // Persist Data
  useEffect(() => {
    localStorage.setItem('cleanflow_data', JSON.stringify(data));
  }, [data]);

  // Persist Session
  useEffect(() => {
    const savedUser = localStorage.getItem('cleanflow_user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  // --- DERIVED STATE (SCOPED TO TENANT) ---
  // If no user is logged in, return empty arrays to ensure security/isolation
  const scopedBusinessId = currentUser?.businessId;

  const currentBusiness = useMemo(() => {
    return data.businesses.find(b => b.id === scopedBusinessId);
  }, [data.businesses, scopedBusinessId]);

  const scopedUsers = useMemo(() => data.users.filter(u => u.businessId === scopedBusinessId), [data.users, scopedBusinessId]);
  const scopedCustomers = useMemo(() => data.customers.filter(c => c.businessId === scopedBusinessId), [data.customers, scopedBusinessId]);
  const scopedServices = useMemo(() => data.services.filter(s => s.businessId === scopedBusinessId), [data.services, scopedBusinessId]);
  const scopedOrders = useMemo(() => data.orders.filter(o => o.businessId === scopedBusinessId), [data.orders, scopedBusinessId]);
  const scopedExpenses = useMemo(() => data.expenses.filter(e => e.businessId === scopedBusinessId), [data.expenses, scopedBusinessId]);
  const scopedPayments = useMemo(() => data.payments.filter(p => p.businessId === scopedBusinessId), [data.payments, scopedBusinessId]);
  const scopedPromotions = useMemo(() => data.promotions.filter(p => p.businessId === scopedBusinessId), [data.promotions, scopedBusinessId]);

  const scopedSettings: AppSettings = useMemo(() => {
    if (currentBusiness) {
      return {
        businessName: currentBusiness.name,
        address: currentBusiness.address,
        phone: currentBusiness.phone,
        currency: currentBusiness.currency,
        taxRate: currentBusiness.taxRate,
        invoicePrefix: currentBusiness.invoicePrefix,
        invoiceFooter: currentBusiness.invoiceFooter
      };
    }
    return { businessName: '', taxRate: 0, currency: '$', invoicePrefix: '' };
  }, [currentBusiness]);


  // --- AUTH ACTIONS ---
  const login = (email: string, pass: string) => {
    // Search across ALL users (Global login)
    const user = data.users.find(u => u.email === email && u.password === pass && u.isActive);
    if (user) {
      // Check if business is active
      const business = data.businesses.find(b => b.id === user.businessId);
      if(business && !business.isActive) {
        alert("This business account is currently suspended.");
        return false;
      }
      
      setCurrentUser(user);
      localStorage.setItem('cleanflow_user', JSON.stringify(user));
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('cleanflow_user');
  };

  // --- ACTIONS (Inject Business ID) ---
  
  const ensureAuth = () => {
    if (!currentUser?.businessId) throw new Error("No active business session");
    return currentUser.businessId;
  }

  const addUser = (userData: Omit<User, 'id' | 'businessId'>) => {
    const businessId = ensureAuth();
    const newUser: User = { ...userData, id: Math.random().toString(36).substr(2, 9), businessId };
    setData(prev => ({ ...prev, users: [...prev.users, newUser] }));
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    const businessId = ensureAuth();
    // Ensure we only update user if they belong to our business
    setData(prev => ({
      ...prev,
      users: prev.users.map(u => (u.id === id && u.businessId === businessId) ? { ...u, ...updates } : u)
    }));
  };

  const addCustomer = (customerData: Omit<Customer, 'id' | 'createdAt' | 'businessId'>): string => {
    const businessId = ensureAuth();
    const newId = Math.random().toString(36).substr(2, 9);
    const newCustomer: Customer = { 
      ...customerData, 
      id: newId, 
      businessId,
      createdAt: new Date().toISOString() 
    };
    setData(prev => ({ ...prev, customers: [...prev.customers, newCustomer] }));
    return newId;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    const businessId = ensureAuth();
    setData(prev => ({
      ...prev,
      customers: prev.customers.map(c => (c.id === id && c.businessId === businessId) ? { ...c, ...updates } : c)
    }));
  };

  const addOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'businessId'>) => {
    const businessId = ensureAuth();
    const newId = Math.random().toString(36).substr(2, 9);
    const newOrder: Order = {
      ...orderData,
      id: newId,
      businessId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (newOrder.promotionId) {
      setData(prev => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        promotions: prev.promotions.map(p => 
          (p.id === newOrder.promotionId && p.businessId === businessId)
            ? { ...p, currentRedemptions: p.currentRedemptions + 1 }
            : p
        )
      }));
    } else {
      setData(prev => ({ ...prev, orders: [newOrder, ...prev.orders] }));
    }
    return newId;
  };

  const updateOrderStatus = (id: string, status: OrderStatus) => {
    const businessId = ensureAuth();
    setData(prev => ({
      ...prev,
      orders: prev.orders.map(o => (o.id === id && o.businessId === businessId) ? { ...o, status, updatedAt: new Date().toISOString() } : o)
    }));
  };

  const updateOrderItems = (orderId: string, newItems: OrderItem[]) => {
    const businessId = ensureAuth();
    setData(prev => {
      const order = prev.orders.find(o => o.id === orderId && o.businessId === businessId);
      if (!order) return prev;

      const subtotal = newItems.reduce((sum, item) => sum + item.totalPrice, 0);
      
      let discountAmount = 0;
      let promotionId = order.promotionId;

      if (promotionId) {
        const promo = prev.promotions.find(p => p.id === promotionId && p.businessId === businessId);
        if (promo) {
          if (promo.type === PromotionType.PERCENTAGE) {
            discountAmount = subtotal * (promo.value / 100);
          } else if (promo.type === PromotionType.FLAT) {
            discountAmount = promo.value;
          } else if (promo.type === PromotionType.SERVICE_BASED && promo.applicableServiceIds) {
            const applicable = newItems
              .filter(i => promo.applicableServiceIds?.includes(i.serviceId))
              .reduce((sum, i) => sum + i.totalPrice, 0);
            discountAmount = applicable * (promo.value / 100);
          }
          discountAmount = Math.min(discountAmount, subtotal);
        }
      }

      // Re-calculate tax based on current business tax rate
      const taxRate = currentBusiness ? currentBusiness.taxRate : 0;
      const taxAmount = ((subtotal - discountAmount) * taxRate) / 100;
      const totalAmount = subtotal - discountAmount + taxAmount;

      return {
        ...prev,
        orders: prev.orders.map(o => o.id === orderId ? {
          ...o,
          items: newItems,
          subtotal,
          discountAmount,
          taxAmount,
          totalAmount,
          updatedAt: new Date().toISOString()
        } : o)
      };
    });
  };

  const deleteOrder = (id: string) => {
    const businessId = ensureAuth();
    setData(prev => {
      const order = prev.orders.find(o => o.id === id && o.businessId === businessId);
      if (!order) return prev;

      let promotions = prev.promotions;
      if (order.promotionId) {
        promotions = promotions.map(p => 
          (p.id === order.promotionId && p.businessId === businessId)
            ? { ...p, currentRedemptions: Math.max(0, p.currentRedemptions - 1) }
            : p
        );
      }
      
      return {
        ...prev,
        promotions,
        orders: prev.orders.filter(o => o.id !== id)
      };
    });
  };

  const addPayment = (paymentData: Omit<Payment, 'id' | 'businessId'>) => {
    const businessId = ensureAuth();
    const newPayment: Payment = { ...paymentData, id: Math.random().toString(36).substr(2, 9), businessId };
    
    setData(prev => {
      const updatedOrders = prev.orders.map(o => {
        if (o.id === paymentData.orderId && o.businessId === businessId) {
          return { ...o, paidAmount: o.paidAmount + paymentData.amount, updatedAt: new Date().toISOString() };
        }
        return o;
      });
      return {
        ...prev,
        payments: [...prev.payments, newPayment],
        orders: updatedOrders
      };
    });
  };

  const addExpense = (expenseData: Omit<Expense, 'id' | 'businessId'>) => {
    const businessId = ensureAuth();
    const newExpense: Expense = { ...expenseData, id: Math.random().toString(36).substr(2, 9), businessId };
    setData(prev => ({ ...prev, expenses: [newExpense, ...prev.expenses] }));
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    const businessId = ensureAuth();
    setData(prev => ({
      ...prev,
      expenses: prev.expenses.map(e => (e.id === id && e.businessId === businessId) ? { ...e, ...updates } : e)
    }));
  };

  const updateSettings = (updates: Partial<AppSettings>) => {
    const businessId = ensureAuth();
    setData(prev => ({
      ...prev,
      businesses: prev.businesses.map(b => b.id === businessId ? {
        ...b,
        name: updates.businessName ?? b.name,
        address: updates.address ?? b.address,
        phone: updates.phone ?? b.phone,
        currency: updates.currency ?? b.currency,
        taxRate: updates.taxRate ?? b.taxRate,
        invoicePrefix: updates.invoicePrefix ?? b.invoicePrefix,
        invoiceFooter: updates.invoiceFooter ?? b.invoiceFooter
      } : b)
    }));
  };

  const updateService = (id: string, updates: Partial<ServiceItem>) => {
    const businessId = ensureAuth();
    setData(prev => ({
      ...prev,
      services: prev.services.map(s => (s.id === id && s.businessId === businessId) ? { ...s, ...updates } : s)
    }));
  };

  const addService = (s: Omit<ServiceItem, 'id' | 'businessId'>) => {
    const businessId = ensureAuth();
    const newService = { ...s, id: Math.random().toString(36).substr(2, 9), businessId };
    setData(prev => ({ ...prev, services: [...prev.services, newService] }));
  };

  const deleteService = (id: string) => {
    const businessId = ensureAuth();
    setData(prev => ({ ...prev, services: prev.services.filter(s => !(s.id === id && s.businessId === businessId)) }));
  };

  // --- MARKETING ACTIONS ---

  const addPromotion = (p: Omit<Promotion, 'id' | 'currentRedemptions' | 'businessId'>) => {
    const businessId = ensureAuth();
    const newPromotion: Promotion = { 
      ...p, 
      id: Math.random().toString(36).substr(2, 9),
      currentRedemptions: 0,
      businessId
    };
    setData(prev => ({ ...prev, promotions: [newPromotion, ...prev.promotions] }));
  };

  const updatePromotion = (id: string, updates: Partial<Promotion>) => {
    const businessId = ensureAuth();
    setData(prev => ({
      ...prev,
      promotions: prev.promotions.map(p => (p.id === id && p.businessId === businessId) ? { ...p, ...updates } : p)
    }));
  };

  const deletePromotion = (id: string) => {
    const businessId = ensureAuth();
    setData(prev => ({ ...prev, promotions: prev.promotions.filter(p => !(p.id === id && p.businessId === businessId)) }));
  };

  const validatePromotion = (code: string, subtotal: number, items: { serviceId: string, totalPrice: number }[]): { valid: boolean; discountAmount: number; promotion?: Promotion; error?: string } => {
    const businessId = ensureAuth();
    const promo = scopedPromotions.find(p => p.code.toLowerCase() === code.toLowerCase());
    
    if (!promo) {
      return { valid: false, discountAmount: 0, error: 'Invalid promotion code' };
    }

    if (promo.status !== PromotionStatus.ACTIVE) {
      return { valid: false, discountAmount: 0, error: 'Promotion is not active' };
    }

    const now = new Date();
    if (now < new Date(promo.startDate)) {
      return { valid: false, discountAmount: 0, error: 'Promotion has not started yet' };
    }
    if (now > new Date(promo.endDate)) {
      return { valid: false, discountAmount: 0, error: 'Promotion has expired' };
    }

    if (promo.maxRedemptions && promo.currentRedemptions >= promo.maxRedemptions) {
      return { valid: false, discountAmount: 0, error: 'Promotion usage limit reached' };
    }

    let discount = 0;

    if (promo.type === PromotionType.FLAT) {
      discount = promo.value;
    } else if (promo.type === PromotionType.PERCENTAGE) {
      discount = subtotal * (promo.value / 100);
    } else if (promo.type === PromotionType.SERVICE_BASED) {
      if (!promo.applicableServiceIds || promo.applicableServiceIds.length === 0) {
        return { valid: false, discountAmount: 0, error: 'Configuration error: No services applicable' };
      }
      
      const applicableItemsTotal = items
        .filter(item => promo.applicableServiceIds?.includes(item.serviceId))
        .reduce((sum, item) => sum + item.totalPrice, 0);
      
      if (applicableItemsTotal === 0) {
        return { valid: false, discountAmount: 0, error: 'Promotion not applicable to items in cart' };
      }

      discount = applicableItemsTotal * (promo.value / 100);
    }

    discount = Math.min(discount, subtotal);

    return { valid: true, discountAmount: discount, promotion: promo };
  };

  return (
    <StoreContext.Provider value={{
      currentUser, login, logout,
      users: scopedUsers,
      customers: scopedCustomers,
      services: scopedServices,
      orders: scopedOrders,
      expenses: scopedExpenses,
      payments: scopedPayments,
      promotions: scopedPromotions,
      settings: scopedSettings,
      addUser, updateUser,
      addCustomer, updateCustomer,
      addOrder, updateOrderStatus, updateOrderItems, deleteOrder,
      addPayment, addExpense, updateExpense,
      updateSettings, updateService, addService, deleteService,
      addPromotion, updatePromotion, deletePromotion, validatePromotion
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};