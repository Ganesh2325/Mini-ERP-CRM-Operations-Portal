export type Role = 'ADMIN' | 'SALES' | 'WAREHOUSE' | 'ACCOUNTS';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  permissions?: string[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  errors?: Array<{ path: string; message: string }>;
  details?: unknown;
}

export type CustomerType = 'RETAIL' | 'WHOLESALE' | 'DISTRIBUTOR';
export type CustomerStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE';
export type StockStatus = 'HEALTHY' | 'LOW_STOCK' | 'OUT_OF_STOCK';
export type ChallanStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
export type MovementType = 'IN' | 'OUT';

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  businessName: string;
  gstNumber?: string | null;
  customerType: CustomerType;
  address: string;
  status: CustomerStatus;
  followUpDate?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  followUps?: FollowUp[];
  challans?: Challan[];
  intelligence?: {
    totalChallans: number;
    totalFollowUps: number;
    totalQuantityPurchased: number;
    lastTransaction?: unknown;
  };
  createdBy?: { id: string; name: string; role?: string };
}

export interface FollowUp {
  id: string;
  customerId: string;
  note: string;
  followUpDate: string;
  createdAt: string;
  createdBy: { id: string; name: string; email?: string };
  customer?: { id: string; name: string; businessName: string };
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minimumStock: number;
  warehouseId: string;
  warehouse?: Warehouse;
  stockStatus: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  quantity: number;
  movementType: MovementType;
  reason: string;
  createdAt: string;
  product: { id: string; name: string; sku: string };
  createdBy: { id: string; name: string; email?: string };
}

export interface ChallanItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
}

export interface Challan {
  id: string;
  challanNumber: string;
  customerId: string;
  totalQuantity: number;
  status: ChallanStatus;
  createdAt: string;
  updatedAt: string;
  customer: Customer | { id: string; name: string; businessName: string };
  createdBy: { id: string; name: string; email?: string };
  items: ChallanItem[];
}

export interface DashboardData {
  metrics: {
    totalCustomers: number;
    totalProducts: number;
    lowStockProducts: number;
    totalChallans: number;
    draftChallans: number;
    confirmedChallans: number;
  };
  lowStockProducts: Product[];
  recentChallans: Challan[];
  upcomingFollowUps: FollowUp[];
  recentMovements: StockMovement[];
}
