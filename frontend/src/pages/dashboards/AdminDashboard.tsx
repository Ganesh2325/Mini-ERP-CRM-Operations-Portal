import { Link } from 'react-router-dom';
import { Badge, Button, Card, PageHeader } from '../../components/ui';
import { formatDateTime, stockStatusLabel } from '../../utils/format';

type AdminData = {
  workspace: string;
  metrics: Record<string, number>;
  roleDistribution: Array<{ role: string; count: number }>;
  activityByRole: Record<string, number>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    currentStock: number;
    minimumStock: number;
    stockStatus: string;
  }>;
  recentActivity: Array<{
    id: string;
    description: string;
    role?: string | null;
    createdAt: string;
    user?: { name: string } | null;
  }>;
};

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <Card>
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-ink-900">{value}</div>
    </Card>
  );
}

export default function AdminDashboard({ data }: { data: AdminData }) {
  const m = data.metrics;
  const maxActivity = Math.max(1, ...Object.values(data.activityByRole));

  return (
    <div>
      <PageHeader
        title="Executive Command Center"
        subtitle={data.workspace}
        actions={
          <div className="flex gap-2">
            <Link to="/audit-logs">
              <Button variant="secondary">Audit Logs</Button>
            </Link>
            <Link to="/users">
              <Button>Manage Users</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Customers" value={m.totalCustomers} />
        <Stat label="Active Customers" value={m.activeCustomers} />
        <Stat label="New Leads" value={m.newLeads} />
        <Stat label="Total Products" value={m.totalProducts} />
        <Stat label="Low Stock" value={m.lowStockProducts} />
        <Stat label="Out of Stock" value={m.outOfStockProducts} />
        <Stat label="Inventory Qty" value={m.totalInventoryQuantity} />
        <Stat label="Draft Challans" value={m.draftChallans} />
        <Stat label="Confirmed Challans" value={m.confirmedChallans} />
        <Stat label="Cancelled Challans" value={m.cancelledChallans} />
        <Stat label="Total Users" value={m.totalUsers} />
        <Stat label="Active Users" value={m.activeUsers} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">System Overview</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Total Users</span><strong>{m.totalUsers}</strong></div>
            <div className="flex justify-between"><span>Active Users</span><strong>{m.activeUsers}</strong></div>
            <div className="flex justify-between"><span>Today's Activity</span><strong>{m.todaysActivity}</strong></div>
          </div>
          <div className="mt-4 space-y-2">
            {data.roleDistribution.map((r) => (
              <div key={r.role} className="flex justify-between text-sm">
                <span>{r.role}</span>
                <Badge tone="info">{r.count}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Activity by Role (Today)</h2>
          <div className="space-y-3">
            {Object.entries(data.activityByRole).map(([role, count]) => (
              <div key={role}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{role}</span>
                  <span>{count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div
                    className="h-2 rounded-full bg-brand-600"
                    style={{ width: `${(count / maxActivity) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Customer / Inventory / Sales</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>Follow-ups today: <strong>{m.followUpsToday}</strong></div>
            <div>Overdue: <strong>{m.overdueFollowUps}</strong></div>
            <div>Stock IN today: <strong>{m.stockInToday}</strong></div>
            <div>Stock OUT today: <strong>{m.stockOutToday}</strong></div>
            <div>Today's challans: <strong>{m.todaysChallans}</strong></div>
            <div>Qty sold: <strong>{m.totalQuantitySold}</strong></div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Recent System Activity</h2>
          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-ink-500">No activity recorded yet</p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.map((a) => (
                <div key={a.id} className="border-l-2 border-brand-500 pl-3">
                  <div className="text-sm font-medium">{a.user?.name ?? 'System'} · {a.role}</div>
                  <div className="text-sm text-ink-700">{a.description}</div>
                  <div className="text-xs text-ink-500">{formatDateTime(a.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Low Stock Products</h2>
          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-ink-500">No products found</p>
          ) : (
            <div className="space-y-2">
              {data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-ink-500">
                      {p.sku} · {p.currentStock}/{p.minimumStock}
                    </div>
                  </div>
                  <Badge tone="warning">{stockStatusLabel(p.stockStatus)}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
