import { Link } from 'react-router-dom';
import { Badge, Button, Card, PageHeader } from '../../components/ui';
import { formatDate } from '../../utils/format';

type SalesData = {
  workspace: string;
  metrics: Record<string, number>;
  pipeline: Record<string, number>;
  recentChallans: Array<{
    id: string;
    challanNumber: string;
    status: string;
    totalQuantity: number;
    customer: { businessName: string };
  }>;
  upcomingFollowUps: Array<{
    id: string;
    note: string;
    followUpDate: string;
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

export default function SalesDashboard({ data }: { data: SalesData }) {
  const m = data.metrics;
  const p = data.pipeline;

  return (
    <div>
      <PageHeader
        title="Sales Workspace"
        subtitle={data.workspace}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/challans/new">
              <Button>Create Sales Challan</Button>
            </Link>
            <Link to="/customers/new">
              <Button variant="secondary">Add Customer</Button>
            </Link>
            <Link to="/follow-ups">
              <Button variant="secondary">Add Follow-up</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="My Customers" value={m.myCustomers} />
        <Stat label="Active Leads" value={m.activeLeads} />
        <Stat label="Follow-ups Today" value={m.followUpsToday} />
        <Stat label="Overdue Follow-ups" value={m.overdueFollowUps} />
        <Stat label="Draft Challans" value={m.draftChallans} />
        <Stat label="Confirmed Challans" value={m.confirmedChallans} />
        <Stat label="Today's Sales Qty" value={m.todaysSalesQuantity} />
        <Stat label="This Month's Qty" value={m.monthlySalesQuantity} />
      </div>

      <Card className="mt-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-500">Sales Pipeline</h2>
        <div className="grid gap-3 sm:grid-cols-5">
          {[
            ['Leads', p.leads],
            ['Active Customers', p.activeCustomers],
            ['Follow-ups', p.followUps],
            ['Draft Challans', p.draftChallans],
            ['Confirmed', p.confirmed],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border border-line bg-brand-50 p-3 text-center">
              <div className="text-2xl font-semibold text-brand-800">{value as number}</div>
              <div className="mt-1 text-xs font-medium text-ink-500">{label as string}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">My Recent Challans</h2>
          {data.recentChallans.length === 0 ? (
            <p className="text-sm text-ink-500">No challans yet. Create your first sales challan.</p>
          ) : (
            <div className="space-y-2">
              {data.recentChallans.map((c) => (
                <Link
                  key={c.id}
                  to={`/challans/${c.id}`}
                  className="flex items-center justify-between rounded-lg border border-line px-3 py-2 hover:bg-brand-50"
                >
                  <div>
                    <div className="font-medium">{c.challanNumber}</div>
                    <div className="text-xs text-ink-500">
                      {c.customer.businessName} · Qty {c.totalQuantity}
                    </div>
                  </div>
                  <Badge tone={c.status === 'CONFIRMED' ? 'success' : 'info'}>{c.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Upcoming Follow-ups</h2>
          {data.upcomingFollowUps.length === 0 ? (
            <p className="text-sm text-ink-500">No follow-ups due today. Your customer pipeline is clear.</p>
          ) : (
            <div className="space-y-2">
              {data.upcomingFollowUps.map((f) => (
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
