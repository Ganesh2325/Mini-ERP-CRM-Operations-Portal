import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { challansApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Challan, PaginationMeta } from '../types';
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
import { formatDate } from '../utils/format';
import { Can } from '../components/Can';

export default function ChallansPage() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Challan[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [status, setStatus] = useState(params.get('status') || '');
  const [page, setPage] = useState(Number(params.get('page') || 1));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(params.get('search') || '');
    setSearch(params.get('search') || '');
    setStatus(params.get('status') || '');
    setPage(Number(params.get('page') || 1));
  }, [params]);

  const syncParams = (next: Partial<{ search: string; status: string; page: number }>) => {
    const p = new URLSearchParams();
    const s = next.search ?? search;
    const st = next.status ?? status;
    const pg = next.page ?? page;
    if (s) p.set('search', s);
    if (st) p.set('status', st);
    if (pg > 1) p.set('page', String(pg));
    setParams(p, { replace: true });
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await challansApi.list({
        search: search || undefined,
        status: status || undefined,
        page,
        limit: 10,
      });
      setItems(res.data.data.items);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load challans'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, search]);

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

  return (
    <div>
      <PageHeader
        title="Sales Challans"
        subtitle="Create drafts and confirm deliveries that update inventory."
        actions={
          <Can permission="challan:create">
            <Link to="/challans/new">
              <Button>Create Challan</Button>
            </Link>
          </Can>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <Input
          placeholder="Search challan number..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
            syncParams({ status: e.target.value, page: 1 });
          }}
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </div>

      {loading ? <LoadingState label="Loading challans..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState title="No challans found" description="Try changing search or status filter." />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-white md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3">Challan Number</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Total Qty</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created By</th>
                  <th className="px-4 py-3">Created Date</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{c.challanNumber}</td>
                    <td className="px-4 py-3">
                      {'businessName' in c.customer ? c.customer.businessName : c.customerId}
                    </td>
                    <td className="px-4 py-3">{c.totalQuantity}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          c.status === 'CONFIRMED' ? 'success' : c.status === 'CANCELLED' ? 'danger' : 'info'
                        }
                      >
                        {c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{c.createdBy.name}</td>
                    <td className="px-4 py-3">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/challans/${c.id}`} className="text-brand-700 hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((c) => (
              <Link key={c.id} to={`/challans/${c.id}`} className="block rounded-xl border border-line bg-white p-4">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-sm font-semibold">{c.challanNumber}</div>
                  <Badge tone={c.status === 'CONFIRMED' ? 'success' : 'info'}>{c.status}</Badge>
                </div>
                <div className="mt-2 text-sm">
                  {'businessName' in c.customer ? c.customer.businessName : ''} · Qty {c.totalQuantity}
                </div>
              </Link>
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
