export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF'
}

export interface Business {
  id: string;
  name: string;
  address: string;
  phone: string;
  currency: string;
  taxRate: number;
  invoicePrefix: string;
  invoiceFooter?: string;
  isActive: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  businessId: string; // Tenant ID
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  password?: string; 
}

export interface Customer {
  id: string;
  businessId: string; // Tenant ID
  name: string;
  phone: string;
  email?: string;
  address?: string; // New field for Phase 4 enhancements
  notes?: string;
  createdAt: string;
}

export enum OrderStatus {
  RECEIVED = 'RECEIVED',
  IN_PROGRESS = 'IN_PROGRESS',
  READY = 'READY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED'
}

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  MANUAL = 'MANUAL'
}

export interface ServiceItem {
  id: string;
  businessId: string; // Tenant ID
  name: string;
  price: number;
  unit: string; // e.g., 'kg', 'pc'
}

export interface OrderItem {
  serviceId: string;
  serviceName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  isManual?: boolean;
}

export interface Payment {
  id: string;
  businessId: string; // Tenant ID
  orderId: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  notes?: string;
}

export interface Order {
  id: string;
  businessId: string; // Tenant ID
  customerId: string;
  customerName: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number; 
  promotionId?: string;   
  promotionCode?: string; 
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  businessId: string; // Tenant ID
  category: string;
  amount: number;
  date: string;
  notes?: string;
  createdBy: string;
}

export interface AppSettings {
  businessName: string;
  taxRate: number; // Percentage
  currency: string;
  invoicePrefix: string;
  address?: string;
  phone?: string;
  invoiceFooter?: string;
}

// --- PHASE 2: MARKETING & PROMOTIONS ---

export enum PromotionType {
  PERCENTAGE = 'PERCENTAGE',
  FLAT = 'FLAT',
  SERVICE_BASED = 'SERVICE_BASED'
}

export enum PromotionStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  DISABLED = 'DISABLED'
}

export interface Promotion {
  id: string;
  businessId: string; // Tenant ID
  name: string;
  code: string;
  description?: string;
  type: PromotionType;
  value: number; 
  applicableServiceIds?: string[]; 
  startDate: string;
  endDate: string;
  maxRedemptions?: number; 
  currentRedemptions: number;
  status: PromotionStatus;
}

// Initial Mock Data Structure
export interface StoreData {
  businesses: Business[]; // New: List of tenants
  users: User[];
  customers: Customer[];
  services: ServiceItem[];
  orders: Order[];
  expenses: Expense[];
  payments: Payment[];
  promotions: Promotion[]; 
}