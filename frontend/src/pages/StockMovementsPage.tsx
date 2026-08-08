import { useEffect, useState } from 'react';
import { productsApi, stockApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { PaginationMeta, Product, StockMovement } from '../types';
import {
  Badge,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
} from '../components/ui';
import { formatDateTime } from '../utils/format';

export default function StockMovementsPage() {
  const [items, setItems] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filteredProducts = products.filter((p) => {
    if (!searchInput.trim()) return true;
    const q = searchInput.trim().toLowerCase();
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await stockApi.movements({
        productId: productId || undefined,
        movementType: movementType || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: 10,
      });
      setItems(res.data.data.items);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load stock movements'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        const res = await productsApi.list({ limit: 100 });
        setProducts(res.data.data.items);
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    void load();
  }, [page, productId, movementType, from, to]);

  return (
    <div>
      <PageHeader title="Stock Movements" subtitle="Audit log of controlled inventory changes." />

      <div className="mb-4 grid gap-3 md:grid-cols-5">
        <Input
          placeholder="Search product list..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          value={productId}
          onChange={(e) => {
            setPage(1);
            setProductId(e.target.value);
          }}
        >
          <option value="">All products</option>
          {filteredProducts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          value={movementType}
          onChange={(e) => {
            setPage(1);
            setMovementType(e.target.value);
          }}
        >
          <option value="">IN / OUT</option>
          <option value="IN">IN</option>
          <option value="OUT">OUT</option>
        </Select>
        <Input
          type="date"
          value={from}
          onChange={(e) => {
            setPage(1);
            setFrom(e.target.value);
          }}
        />
        <Input
          type="date"
          value={to}
          onChange={(e) => {
            setPage(1);
            setTo(e.target.value);
          }}
        />
      </div>

      {loading ? <LoadingState label="Loading stock movements..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState title="No inventory records found" description="Try adjusting filters." />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-white md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Created By</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {items.map((m) => (
                  <tr key={m.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <div className="font-medium">{m.product.name}</div>
                      <div className="font-mono text-xs text-ink-500">{m.product.sku}</div>
                    </td>
                    <td className="px-4 py-3">{m.quantity}</td>
                    <td className="px-4 py-3">
                      <Badge tone={m.movementType === 'OUT' ? 'warning' : 'success'}>{m.movementType}</Badge>
                    </td>
                    <td className="px-4 py-3">{m.reason}</td>
                    <td className="px-4 py-3">{m.createdBy.name}</td>
                    <td className="px-4 py-3">{formatDateTime(m.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((m) => (
              <div key={m.id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">{m.product.name}</div>
                  <Badge tone={m.movementType === 'OUT' ? 'warning' : 'success'}>
                    {m.movementType} {m.quantity}
                  </Badge>
                </div>
                <div className="mt-2 text-sm">{m.reason}</div>
                <div className="mt-1 text-xs text-ink-500">
                  {m.createdBy.name} · {formatDateTime(m.createdAt)}
                </div>
              </div>
            ))}
          </div>

          <Pagination page={meta.page} totalPages={meta.totalPages} onChange={setPage} />
        </>
      ) : null}
    </div>
  );
}
