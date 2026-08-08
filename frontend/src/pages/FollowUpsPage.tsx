import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { customersApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { FollowUp, PaginationMeta } from '../types';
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

export default function FollowUpsPage() {
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const bucket = params.get('bucket') || '';
  const [items, setItems] = useState<FollowUp[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [page, setPage] = useState(Number(params.get('page') || 1));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(params.get('search') || '');
    setSearch(params.get('search') || '');
    setPage(Number(params.get('page') || 1));
  }, [params]);

  const syncParams = (next: Partial<{ search: string; bucket: string; page: number }>) => {
    const p = new URLSearchParams();
    const s = next.search ?? search;
    const b = next.bucket ?? bucket;
    const pg = next.page ?? page;
    if (s) p.set('search', s);
    if (b) p.set('bucket', b);
    if (pg > 1) p.set('page', String(pg));
    setParams(p, { replace: true });
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await customersApi.listAllFollowUps({
        bucket: bucket || undefined,
        search: search || undefined,
        page,
        limit: 10,
      });
      setItems(res.data.data.items);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load follow-ups'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, bucket, search]);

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
        title="Follow-up Center"
        subtitle="Today, upcoming, and overdue CRM follow-ups."
        actions={
          <Can permission="customer:read">
            <Link to="/customers">
              <Button variant="secondary">Open Customers</Button>
            </Link>
          </Can>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <Input
          placeholder="Search customer or note..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select
          value={bucket}
          onChange={(e) => {
            setPage(1);
            syncParams({ bucket: e.target.value, page: 1 });
          }}
        >
          <option value="">All follow-ups</option>
          <option value="today">Today</option>
          <option value="upcoming">Upcoming</option>
          <option value="overdue">Overdue</option>
        </Select>
      </div>

      {loading ? <LoadingState label="Loading follow-ups..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState title="No follow-ups found" description="Try another search or filter." />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <div className="space-y-3">
            {items.map((f) => {
              const overdue =
                bucket === 'overdue' || new Date(f.followUpDate) < new Date(new Date().toDateString());
              return (
                <div
                  key={f.id}
                  className={`rounded-xl border px-4 py-3 ${
                    overdue && bucket !== 'upcoming' ? 'border-red-100 bg-red-50' : 'border-line bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{f.customer?.businessName ?? 'Customer'}</div>
                      <div className="text-xs text-ink-500">Due {formatDate(f.followUpDate)}</div>
                    </div>
                    <Badge tone={overdue ? 'danger' : 'info'}>{overdue ? 'OVERDUE' : 'SCHEDULED'}</Badge>
                  </div>
                  <p className="mt-2 text-sm">{f.note}</p>
                  {f.customer?.id ? (
                    <Link to={`/customers/${f.customer.id}`} className="mt-2 inline-block text-sm text-brand-700">
                      View Customer
                    </Link>
                  ) : null}
                </div>
              );
            })}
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
