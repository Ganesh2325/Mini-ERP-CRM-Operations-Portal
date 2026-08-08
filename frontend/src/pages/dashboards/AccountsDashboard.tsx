import { Link } from 'react-router-dom';
import { Badge, Button, Card, PageHeader } from '../../components/ui';
import { formatDate } from '../../utils/format';

type AccountsData = {
  workspace: string;
  metrics: Record<string, number>;
  customerTypeDistribution: Array<{ type: string; count: number }>;
  customerIntelligence: Array<{
    id: string;
    name: string;
    businessName: string;
    customerType: string;
    status: string;
    followUpDate?: string | null;
    totalChallans: number;
    totalQuantityPurchased: number;
  }>;
  overdueFollowUpsList: Array<{
    id: string;
    followUpDate: string;
    note: string;
    customer?: { id: string; businessName: string };
  }>;
  todaysFollowUps: Array<{
    id: string;
    followUpDate: string;
    note: string;
    customer?: { id: string; businessName: string };
  }>;
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </Card>
  );
}

export default function AccountsDashboard({ data }: { data: AccountsData }) {
  const m = data.metrics;

  return (
    <div>
      <PageHeader
        title="Customer CRM Workspace"
        subtitle={data.workspace}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/customers/new">
              <Button>Add Customer</Button>
            </Link>
            <Link to="/follow-ups">
              <Button variant="secondary">Follow-ups</Button>
            </Link>
            <Link to="/challans">
              <Button variant="secondary">View Challans</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Customers" value={m.totalCustomers} />
        <Stat label="New Leads" value={m.newLeads} />
        <Stat label="Active Customers" value={m.activeCustomers} />
        <Stat label="Inactive Customers" value={m.inactiveCustomers} />
        <Stat label="Follow-ups Today" value={m.followUpsToday} />
        <Stat label="Overdue Follow-ups" value={m.overdueFollowUps} />
        <Stat label="Added This Month" value={m.customersAddedThisMonth} />
        <Stat label="Confirmed Challans" value={m.confirmedChallans} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Customer Type Distribution</h2>
          {data.customerTypeDistribution.length === 0 ? (
            <p className="text-sm text-ink-500">No customers found</p>
          ) : (
            <div className="space-y-2">
              {data.customerTypeDistribution.map((t) => (
                <div key={t.type} className="flex justify-between text-sm">
                  <span>{t.type}</span>
                  <Badge tone="info">{t.count}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Customer Intelligence</h2>
          {data.customerIntelligence.length === 0 ? (
            <p className="text-sm text-ink-500">No customers found</p>
          ) : (
            <div className="space-y-2">
              {data.customerIntelligence.map((c) => (
                <Link
                  key={c.id}
                  to={`/customers/${c.id}`}
                  className="block rounded-lg border border-line px-3 py-2 hover:bg-brand-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{c.businessName}</div>
                      <div className="text-xs text-ink-500">
                        {c.name} · {c.customerType}
                      </div>
                    </div>
                    <Badge tone={c.status === 'ACTIVE' ? 'success' : 'info'}>{c.status}</Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-ink-500">
                    <div>Challans: <strong className="text-ink-900">{c.totalChallans}</strong></div>
                    <div>Qty: <strong className="text-ink-900">{c.totalQuantityPurchased}</strong></div>
                    <div>Next: <strong className="text-ink-900">{formatDate(c.followUpDate)}</strong></div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Overdue Follow-ups</h2>
          {data.overdueFollowUpsList.length === 0 ? (
            <p className="text-sm text-ink-500">No overdue customer follow-ups.</p>
          ) : (
            <div className="space-y-2">
              {data.overdueFollowUpsList.map((f) => (
                <div key={f.id} className="rounded-lg border border-red-100 bg-red-50 px-3 py-2">
                  <div className="font-medium">{f.customer?.businessName}</div>
                  <div className="text-xs text-danger">Due {formatDate(f.followUpDate)}</div>
                  <div className="mt-1 text-sm">{f.note}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Today's Follow-ups</h2>
          {data.todaysFollowUps.length === 0 ? (
            <p className="text-sm text-ink-500">No follow-ups scheduled for today.</p>
          ) : (
            <div className="space-y-2">
              {data.todaysFollowUps.map((f) => (
                <div key={f.id} className="rounded-lg border border-line px-3 py-2">
                  <div className="font-medium">{f.customer?.businessName}</div>
                  <div className="text-xs text-ink-500">{formatDate(f.followUpDate)}</div>
                  <div className="mt-1 text-sm">{f.note}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
