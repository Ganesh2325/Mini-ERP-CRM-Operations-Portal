import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { productsApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { PaginationMeta, Product, Warehouse } from '../types';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
} from '../components/ui';
import { formatCurrency, stockStatusLabel } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { Can } from '../components/Can';

export default function ProductsPage() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [warehouseId, setWarehouseId] = useState(params.get('warehouseId') || '');
  const [lowStock, setLowStock] = useState(params.get('lowStock') === 'true');
  const [page, setPage] = useState(Number(params.get('page') || 1));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(params.get('search') || '');
    setSearch(params.get('search') || '');
    setCategory(params.get('category') || '');
    setWarehouseId(params.get('warehouseId') || '');
    setLowStock(params.get('lowStock') === 'true');
    setPage(Number(params.get('page') || 1));
  }, [params]);

  const syncParams = (next: Partial<{ search: string; category: string; warehouseId: string; lowStock: boolean; page: number }>) => {
    const p = new URLSearchParams();
    const s = next.search ?? search;
    const c = next.category ?? category;
    const w = next.warehouseId ?? warehouseId;
    const ls = next.lowStock ?? lowStock;
    const pg = next.page ?? page;
    if (s) p.set('search', s);
    if (c) p.set('category', c);
    if (w) p.set('warehouseId', w);
    if (ls) p.set('lowStock', 'true');
    if (pg > 1) p.set('page', String(pg));
    setParams(p, { replace: true });
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await productsApi.list({
        search: search || undefined,
        category: category || undefined,
        warehouseId: warehouseId || undefined,
        lowStock: lowStock || undefined,
        page,
        limit: 10,
      });
      setItems(res.data.data.items);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load products'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        const [w, c] = await Promise.all([productsApi.warehouses(), productsApi.categories()]);
        setWarehouses(w.data.data);
        setCategories(c.data.data);
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    void load();
  }, [page, category, warehouseId, lowStock, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next === search) return;
      setSearch(next);
      setPage(1);
      syncParams({ search: next, page: 1 });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const tone = (status: string) =>
    status === 'OUT_OF_STOCK' ? 'danger' : status === 'LOW_STOCK' ? 'warning' : 'success';

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Inventory catalogue with stock health indicators."
        actions={
          <Can permission="product:create">
            <Link to="/products/new">
              <Button>Add Product</Button>
            </Link>
          </Can>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <Input
          placeholder="Search name or SKU..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
            syncParams({ category: e.target.value, page: 1 });
          }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Select
          value={warehouseId}
          onChange={(e) => {
            setWarehouseId(e.target.value);
            setPage(1);
            syncParams({ warehouseId: e.target.value, page: 1 });
          }}
        >
          <option value="">All warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
        <Select
          value={lowStock ? 'true' : ''}
          onChange={(e) => {
            const next = e.target.value === 'true';
            setLowStock(next);
            setPage(1);
            syncParams({ lowStock: next, page: 1 });
          }}
        >
          <option value="">All stock</option>
          <option value="true">Low stock only</option>
        </Select>
      </div>

      {loading ? <LoadingState label="Loading products..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState title="No products found" description="Try changing search or filters." />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-white lg:block">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Min</th>
                  <th className="px-4 py-3">Warehouse</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-3">{p.category}</td>
                    <td className="px-4 py-3">{formatCurrency(p.unitPrice)}</td>
                    <td className="px-4 py-3">{p.currentStock}</td>
                    <td className="px-4 py-3">{p.minimumStock}</td>
                    <td className="px-4 py-3">{p.warehouse?.name}</td>
                    <td className="px-4 py-3">
                      <Badge tone={tone(p.stockStatus)}>{stockStatusLabel(p.stockStatus)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {can('product:update') ? (
                        <Link to={`/products/${p.id}/edit`} className="text-brand-700 hover:underline">
                          Edit
                        </Link>
                      ) : (
                        <span className="text-ink-500">View only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {items.map((p) => (
              <div key={p.id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{p.name}</div>
                    <div className="font-mono text-xs text-ink-500">{p.sku}</div>
                  </div>
                  <Badge tone={tone(p.stockStatus)}>{stockStatusLabel(p.stockStatus)}</Badge>
                </div>
                <div className="mt-2 text-sm">
                  {formatCurrency(p.unitPrice)} · Stock {p.currentStock}/{p.minimumStock}
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onChange={(p) => {
              setPage(p);
              syncParams({ page: p });
            }}
          />
        </>
      ) : null}
    </div>
  );
}
