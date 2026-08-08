import { useEffect, useState } from 'react';
import { usersApi } from '../services';
import { getErrorMessage } from '../services/api';
import { Badge, Card, ErrorState, LoadingState, PageHeader } from '../components/ui';

export default function RolesPage() {
  const [data, setData] = useState<{
    roles: Array<{ role: string; permissions: string[] }>;
    matrix: Array<{ label: string; permission: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await usersApi.roles();
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load roles'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Loading roles & permissions..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const roleOrder = ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'];

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        subtitle="Inspect the permission matrix for each operational role."
      />

      <div className="mb-4 grid gap-3 md:grid-cols-4">
        {data.roles.map((r) => (
          <Card key={r.role}>
            <div className="text-sm font-semibold">{r.role}</div>
            <div className="mt-1 text-xs text-ink-500">{r.permissions.length} permissions</div>
          </Card>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase tracking-wide text-ink-500">
            <tr>
              <th className="px-4 py-3">Permission</th>
              {roleOrder.map((r) => (
                <th key={r} className="px-4 py-3">{r}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.matrix.map((row) => (
              <tr key={row.permission} className="border-t border-line">
                <td className="px-4 py-3 font-medium">{row.label}</td>
                {roleOrder.map((role) => {
                  const has = data.roles.find((r) => r.role === role)?.permissions.includes(row.permission);
                  return (
                    <td key={role} className="px-4 py-3">
                      <Badge tone={has ? 'success' : 'neutral'}>{has ? 'Yes' : 'No'}</Badge>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
