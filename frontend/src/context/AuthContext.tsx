import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Role, User } from '../types';
import { getPermissionsForRole, type Permission } from '../auth/permissions';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  permissions: Permission[];
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadUser(): User | null {
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() => loadUser());

  const permissions = useMemo(() => {
    if (user?.permissions?.length) return user.permissions as Permission[];
    if (user?.role) return getPermissionsForRole(user.role);
    return [];
  }, [user]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const { data } = await authApi.login(email, password);
      const nextUser = {
        ...data.data.user,
        permissions: data.data.user.permissions ?? getPermissionsForRole(data.data.user.role),
      };
      localStorage.setItem('token', data.data.token);
      localStorage.setItem('user', JSON.stringify(nextUser));
      setToken(data.data.token);
      setUser(nextUser);
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Login failed'));
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => (user ? roles.includes(user.role) : false),
    [user]
  );

  const can = useCallback(
    (permission: Permission) => permissions.includes(permission),
    [permissions]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      permissions,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      hasRole,
      can,
    }),
    [user, token, permissions, login, logout, hasRole, can]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
