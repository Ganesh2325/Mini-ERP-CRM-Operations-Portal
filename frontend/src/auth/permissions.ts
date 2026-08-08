import type { Role } from '../types';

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

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: [...PERMISSIONS],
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

export function getPermissionsForRole(role: Role): Permission[] {
  return [...ROLE_PERMISSIONS[role]];
}
