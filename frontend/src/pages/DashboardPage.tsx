import { useEffect, useState } from 'react';
import { dashboardApi } from '../services';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ErrorState, LoadingState } from '../components/ui';
import AdminDashboard from './dashboards/AdminDashboard';
import SalesDashboard from './dashboards/SalesDashboard';
import WarehouseDashboard from './dashboards/WarehouseDashboard';
import AccountsDashboard from './dashboards/AccountsDashboard';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.get();
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user?.role]);

  if (loading) return <LoadingState label="Loading your workspace..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data || !user) return null;

  if (user.role === 'ADMIN') return <AdminDashboard data={data as never} />;
  if (user.role === 'SALES') return <SalesDashboard data={data as never} />;
  if (user.role === 'WAREHOUSE') return <WarehouseDashboard data={data as never} />;
  return <AccountsDashboard data={data as never} />;
}
