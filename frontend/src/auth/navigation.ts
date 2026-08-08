import type { Role } from '../types';
import type { Permission } from './permissions';

export interface NavItem {
  to: string;
  label: string;
  permission?: Permission;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const navigationByRole: Record<Role, NavSection[]> = {
  ADMIN: [
    {
      title: 'Command Center',
      items: [{ to: '/', label: 'Dashboard' }],
    },
    {
      title: 'CRM',
      items: [
        { to: '/customers', label: 'Customers', permission: 'customer:read' },
        { to: '/follow-ups', label: 'Follow-ups', permission: 'followup:read' },
      ],
    },
    {
      title: 'Inventory',
      items: [
        { to: '/products', label: 'Products', permission: 'product:read' },
        { to: '/products?lowStock=true', label: 'Low Stock Alerts', permission: 'stock:read' },
        { to: '/stock', label: 'Stock Movements', permission: 'stock:movement:read' },
        { to: '/stock/in', label: 'Stock IN', permission: 'stock:in' },
      ],
    },
    {
      title: 'Sales',
      items: [
        { to: '/challans', label: 'Sales Challans', permission: 'challan:read' },
        { to: '/challans?status=DRAFT', label: 'Draft Challans', permission: 'challan:read' },
        { to: '/challans?status=CONFIRMED', label: 'Confirmed Challans', permission: 'challan:read' },
        { to: '/challans?status=CANCELLED', label: 'Cancelled Challans', permission: 'challan:read' },
      ],
    },
    {
      title: 'People',
      items: [
        { to: '/users', label: 'Users', permission: 'user:read' },
        { to: '/roles', label: 'Roles & Permissions', permission: 'roles:read' },
      ],
    },
    {
      title: 'Monitoring',
      items: [{ to: '/audit-logs', label: 'Audit Logs', permission: 'audit:read' }],
    },
  ],
  SALES: [
    {
      title: 'Workspace',
      items: [{ to: '/', label: 'Dashboard' }],
    },
    {
      title: 'Customers',
      items: [
        { to: '/customers', label: 'Customers', permission: 'customer:read' },
        { to: '/follow-ups', label: 'Follow-ups', permission: 'followup:read' },
      ],
    },
    {
      title: 'Sales',
      items: [
        { to: '/challans', label: 'Sales Challans', permission: 'challan:read' },
        { to: '/challans/new', label: 'Create Challan', permission: 'challan:create' },
        { to: '/challans?status=DRAFT', label: 'Draft Challans', permission: 'challan:read' },
        { to: '/challans?status=CONFIRMED', label: 'Confirmed Challans', permission: 'challan:read' },
      ],
    },
    {
      title: 'Products',
      items: [{ to: '/products', label: 'Product Catalog', permission: 'product:read' }],
    },
  ],
  WAREHOUSE: [
    {
      title: 'Workspace',
      items: [{ to: '/', label: 'Dashboard' }],
    },
    {
      title: 'Products',
      items: [
        { to: '/products', label: 'Products', permission: 'product:read' },
        { to: '/products/new', label: 'Add Product', permission: 'product:create' },
      ],
    },
    {
      title: 'Inventory',
      items: [
        { to: '/products?lowStock=true', label: 'Low Stock', permission: 'stock:read' },
        { to: '/stock/in', label: 'Stock IN', permission: 'stock:in' },
        { to: '/stock', label: 'Movement History', permission: 'stock:movement:read' },
      ],
    },
    {
      title: 'Fulfillment',
      items: [
        { to: '/challans?status=CONFIRMED', label: 'Confirmed Challans', permission: 'challan:read' },
      ],
    },
  ],
  ACCOUNTS: [
    {
      title: 'Workspace',
      items: [{ to: '/', label: 'Dashboard' }],
    },
    {
      title: 'Customer CRM',
      items: [
        { to: '/customers', label: 'Customers', permission: 'customer:read' },
        { to: '/customers?status=LEAD', label: 'Leads', permission: 'customer:read' },
        { to: '/customers?status=ACTIVE', label: 'Active Customers', permission: 'customer:read' },
        { to: '/follow-ups', label: 'Follow-ups', permission: 'followup:read' },
        { to: '/follow-ups?bucket=overdue', label: 'Overdue Follow-ups', permission: 'followup:read' },
      ],
    },
    {
      title: 'Business Records',
      items: [
        { to: '/challans', label: 'Challans', permission: 'challan:read' },
        { to: '/challans?status=CONFIRMED', label: 'Confirmed Sales', permission: 'challan:read' },
      ],
    },
    {
      title: 'Product Information',
      items: [{ to: '/products', label: 'Products / Price List', permission: 'product:read' }],
    },
  ],
};
