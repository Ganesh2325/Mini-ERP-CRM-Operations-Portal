import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';
import type { Permission } from '../auth/permissions';
import { Card } from './ui';

export function ProtectedRoute({
  roles,
  permissions,
}: {
  roles?: Role[];
  permissions?: Permission[];
}) {
  const { isAuthenticated, user, hasRole, can } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !hasRole(...roles)) {
    return (
      <div className="p-6">
        <Card>
          <p className="text-sm text-danger">You do not have access to this page.</p>
        </Card>
      </div>
    );
  }

  if (permissions && !permissions.some((p) => can(p))) {
    return (
      <div className="p-6">
        <Card>
          <p className="text-sm text-danger">You do not have permission to access this page.</p>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}
