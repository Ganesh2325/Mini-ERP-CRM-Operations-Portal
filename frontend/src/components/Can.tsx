import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Permission } from '../auth/permissions';

export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission | Permission[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can } = useAuth();
  const permissions = Array.isArray(permission) ? permission : [permission];
  const allowed = permissions.some((p) => can(p));
  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}
