import { Role } from '@prisma/client';

export const PERMISSIONS = [
  'customer:create',
  'customer:read',
  'customer:update',
  'followup:create',
  'followup:read',
  'product:create',
  'product:read',
  'product:update',
  'stock:read',
  'stock:in',
  'stock:movement:read',
  'challan:create',
  'challan:read',
  'challan:confirm',
  'challan:cancel',
  'user:create',
  'user:read',
  'user:update',
  'audit:read',
  'roles:read',
  'dashboard:admin',
  'dashboard:sales',
  'dashboard:warehouse',
  'dashboard:accounts',
  'reports:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL_ADMIN: Permission[] = [...PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: ALL_ADMIN,
  SALES: [
    'customer:create',
    'customer:read',
    'customer:update',
    'followup:create',
    'followup:read',
    'product:read',
    'stock:read',
    'stock:movement:read',
    'challan:create',
    'challan:read',
    'challan:confirm',
    'challan:cancel',
    'dashboard:sales',
  ],
  WAREHOUSE: [
    'customer:read',
    'product:create',
    'product:read',
    'product:update',
    'stock:read',
    'stock:in',
    'stock:movement:read',
    'challan:read',
    'dashboard:warehouse',
  ],
  ACCOUNTS: [
    'customer:create',
    'customer:read',
    'customer:update',
    'followup:create',
    'followup:read',
    'product:read',
    'stock:read',
    'stock:movement:read',
    'challan:read',
    'dashboard:accounts',
    'reports:read',
  ],
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getPermissionsForRole(role: Role): Permission[] {
  return [...ROLE_PERMISSIONS[role]];
}

export const PERMISSION_MATRIX = [
  { label: 'Customer Create', permission: 'customer:create' as Permission },
  { label: 'Customer Read', permission: 'customer:read' as Permission },
  { label: 'Customer Update', permission: 'customer:update' as Permission },
  { label: 'Follow-up Create', permission: 'followup:create' as Permission },
  { label: 'Follow-up Read', permission: 'followup:read' as Permission },
  { label: 'Product Create', permission: 'product:create' as Permission },
  { label: 'Product Read', permission: 'product:read' as Permission },
  { label: 'Product Update', permission: 'product:update' as Permission },
  { label: 'Stock Read', permission: 'stock:read' as Permission },
  { label: 'Stock IN', permission: 'stock:in' as Permission },
  { label: 'Stock Movement Read', permission: 'stock:movement:read' as Permission },
  { label: 'Challan Create', permission: 'challan:create' as Permission },
  { label: 'Challan Read', permission: 'challan:read' as Permission },
  { label: 'Challan Confirm', permission: 'challan:confirm' as Permission },
  { label: 'Challan Cancel', permission: 'challan:cancel' as Permission },
  { label: 'User Management', permission: 'user:create' as Permission },
  { label: 'Audit Logs', permission: 'audit:read' as Permission },
  { label: 'Reports', permission: 'reports:read' as Permission },
];
