import { Link } from 'react-router-dom';
import { Badge, Button, Card, PageHeader } from '../../components/ui';
import { formatDateTime, stockStatusLabel } from '../../utils/format';

type WarehouseData = {
  workspace: string;
  metrics: Record<string, number>;
  inventoryHealth: { percent: number; healthy: number; lowStock: number; outOfStock: number };
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    currentStock: number;
    minimumStock: number;
    stockStatus: string;
  }>;
  outOfStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    currentStock: number;
    stockStatus: string;
  }>;
  recentMovements: Array<{
    id: string;
    quantity: number;
    movementType: string;
    reason: string;
    createdAt: string;
    product: { name: string };
    createdBy: { name: string };
  }>;
  confirmedChallans: Array<{
    id: string;
    challanNumber: string;
    totalQuantity: number;
    customer: { businessName: string };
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

export default function WarehouseDashboard({ data }: { data: WarehouseData }) {
  const m = data.metrics;
  const h = data.inventoryHealth;

  return (
    <div>
      <PageHeader
        title="Inventory Command Center"
        subtitle={data.workspace}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/products/new">
              <Button>Add Product</Button>
            </Link>
            <Link to="/stock/in">
              <Button variant="secondary">Stock IN</Button>
            </Link>
            <Link to="/products?lowStock=true">
              <Button variant="secondary">View Low Stock</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Products" value={m.totalProducts} />
        <Stat label="Total Stock Units" value={m.totalStockUnits} />
        <Stat label="Low Stock Items" value={m.lowStockItems} />
        <Stat label="Out of Stock Items" value={m.outOfStockItems} />
        <Stat label="Stock IN Today" value={m.stockInToday} />
        <Stat label="Stock OUT Today" value={m.stockOutToday} />
        <Stat label="Pending Alerts" value={m.pendingInventoryAlerts} />
      </div>

      <Card className="mt-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Inventory Health</h2>
        <div className="mb-2 flex items-end justify-between">
          <div className="text-3xl font-semibold text-brand-700">{h.percent}%</div>
          <div className="text-sm text-ink-500">
            Healthy {h.healthy} · Low {h.lowStock} · Out {h.outOfStock}
          </div>
        </div>
        <div className="h-3 rounded-full bg-slate-100">
          <div className="h-3 rounded-full bg-brand-600" style={{ width: `${h.percent}%` }} />
        </div>
        {h.percent >= 80 ? (
          <p className="mt-3 text-sm text-ink-500">Inventory is healthy. No critical stock crisis.</p>
        ) : (
          <p className="mt-3 text-sm text-warning">Inventory needs attention — review low and out-of-stock items.</p>
        )}
      </Card>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Low Stock Alerts</h2>
          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-ink-500">No low stock alerts.</p>
          ) : (
            <div className="space-y-2">
              {data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-ink-500">
                      Stock {p.currentStock} / Min {p.minimumStock}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="warning">{stockStatusLabel(p.stockStatus)}</Badge>
                    <Link to="/stock/in" className="text-xs text-brand-700">
                      Stock IN
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Out of Stock</h2>
          {data.outOfStockProducts.length === 0 ? (
            <p className="text-sm text-ink-500">No out-of-stock products.</p>
          ) : (
            <div className="space-y-2">
              {data.outOfStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-ink-500">{p.sku}</div>
                  </div>
                  <Badge tone="danger">OUT OF STOCK</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Recent Stock Movements</h2>
          {data.recentMovements.length === 0 ? (
            <p className="text-sm text-ink-500">No inventory records found</p>
          ) : (
            <div className="space-y-2">
              {data.recentMovements.map((mv) => (
                <div key={mv.id} className="rounded-lg border border-line px-3 py-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{mv.product.name}</span>
                    <Badge tone={mv.movementType === 'OUT' ? 'warning' : 'success'}>
                      {mv.movementType} {mv.quantity}
                    </Badge>
                  </div>
                  <div className="text-xs text-ink-500">
                    {mv.reason} · {mv.createdBy.name} · {formatDateTime(mv.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Confirmed Challans (Fulfillment)</h2>
          {data.confirmedChallans.length === 0 ? (
            <p className="text-sm text-ink-500">No challans found</p>
          ) : (
            <div className="space-y-2">
              {data.confirmedChallans.map((c) => (
                <Link key={c.id} to={`/challans/${c.id}`} className="block rounded-lg border border-line px-3 py-2 hover:bg-brand-50">
                  <div className="font-medium">{c.challanNumber}</div>
                  <div className="text-xs text-ink-500">
                    {c.customer.businessName} · Qty {c.totalQuantity}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
