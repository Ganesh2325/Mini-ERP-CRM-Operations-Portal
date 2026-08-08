import api from './api';
import type {
  ApiResponse,
  Challan,
  Customer,
  FollowUp,
  PaginationMeta,
  Product,
  StockMovement,
  User,
  Warehouse,
} from '../types';

export const authApi = {
  login: (email: string, password: string) =>
    api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', { email, password }),
  me: () => api.get<ApiResponse<User>>('/auth/me'),
};

export const dashboardApi = {
  get: () => api.get<ApiResponse<Record<string, unknown>>>('/dashboard'),
};

export const customersApi = {
  list: (params?: Record<string, string | number | undefined>) =>
    api.get<ApiResponse<{ items: Customer[]; meta: PaginationMeta }>>('/customers', { params }),
  get: (id: string) => api.get<ApiResponse<Customer>>(`/customers/${id}`),
  create: (data: Partial<Customer>) => api.post<ApiResponse<Customer>>('/customers', data),
  update: (id: string, data: Partial<Customer>) =>
    api.put<ApiResponse<Customer>>(`/customers/${id}`, data),
  listFollowUps: (customerId: string) =>
    api.get<ApiResponse<FollowUp[]>>(`/customers/${customerId}/follow-ups`),
  createFollowUp: (customerId: string, data: { note: string; followUpDate: string }) =>
    api.post<ApiResponse<FollowUp>>(`/customers/${customerId}/follow-ups`, data),
  listAllFollowUps: (params?: Record<string, string | number | undefined>) =>
    api.get<ApiResponse<{ items: FollowUp[]; meta: PaginationMeta }>>('/customers/follow-ups/all', {
      params,
    }),
};

export const productsApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) =>
    api.get<ApiResponse<{ items: Product[]; meta: PaginationMeta }>>('/products', { params }),
  get: (id: string) => api.get<ApiResponse<Product>>(`/products/${id}`),
  create: (data: Record<string, unknown>) => api.post<ApiResponse<Product>>('/products', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<Product>>(`/products/${id}`, data),
  warehouses: () => api.get<ApiResponse<Warehouse[]>>('/products/meta/warehouses'),
  categories: () => api.get<ApiResponse<string[]>>('/products/meta/categories'),
};

export const stockApi = {
  movements: (params?: Record<string, string | number | undefined>) =>
    api.get<ApiResponse<{ items: StockMovement[]; meta: PaginationMeta }>>('/stock/movements', {
      params,
    }),
  stockIn: (data: { productId: string; quantity: number; reason: string }) =>
    api.post('/stock/in', data),
};

export const challansApi = {
  list: (params?: Record<string, string | number | undefined>) =>
    api.get<ApiResponse<{ items: Challan[]; meta: PaginationMeta }>>('/challans', { params }),
  get: (id: string) => api.get<ApiResponse<Challan>>(`/challans/${id}`),
  create: (data: { customerId: string; items: Array<{ productId: string; quantity: number }> }) =>
    api.post<ApiResponse<Challan>>('/challans', data),
  confirm: (id: string) => api.post<ApiResponse<Challan>>(`/challans/${id}/confirm`),
  cancel: (id: string) => api.post<ApiResponse<Challan>>(`/challans/${id}/cancel`),
};

export const usersApi = {
  list: () => api.get<ApiResponse<User[]>>('/users'),
  get: (id: string) => api.get<ApiResponse<User>>(`/users/${id}`),
  create: (data: { name: string; email: string; password: string; role: string }) =>
    api.post<ApiResponse<User>>('/users', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<User>>(`/users/${id}`, data),
  roles: () =>
    api.get<
      ApiResponse<{
        roles: Array<{ role: string; permissions: string[] }>;
        matrix: Array<{ label: string; permission: string }>;
      }>
    >('/users/roles'),
};

export const auditApi = {
  list: (params?: Record<string, string | number | undefined>) =>
    api.get<ApiResponse<{ items: AuditLog[]; meta: PaginationMeta }>>('/audit-logs', { params }),
  get: (id: string) => api.get<ApiResponse<AuditLog>>(`/audit-logs/${id}`),
};

export interface AuditLog {
  id: string;
  userId?: string | null;
  role?: string | null;
  action: string;
  module: string;
  entityType?: string | null;
  entityId?: string | null;
  description: string;
  metadata?: unknown;
  createdAt: string;
  user?: { id: string; name: string; email: string; role: string } | null;
}
