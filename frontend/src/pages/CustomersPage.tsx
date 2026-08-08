import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { customersApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Customer, PaginationMeta } from '../types';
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
import { useAuth } from '../context/AuthContext';
import { Can } from '../components/Can';

export default function CustomersPage() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Customer[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [status, setStatus] = useState(params.get('status') || '');
  const [customerType, setCustomerType] = useState(params.get('customerType') || '');
  const [page, setPage] = useState(Number(params.get('page') || 1));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(params.get('search') || '');
    setSearch(params.get('search') || '');
    setStatus(params.get('status') || '');
    setCustomerType(params.get('customerType') || '');
    setPage(Number(params.get('page') || 1));
  }, [params]);

  const syncParams = (next: {
    search?: string;
    status?: string;
    customerType?: string;
    page?: number;
  }) => {
    const p = new URLSearchParams();
    const s = next.search ?? search;
    const st = next.status ?? status;
    const ct = next.customerType ?? customerType;
    const pg = next.page ?? page;
    if (s) p.set('search', s);
    if (st) p.set('status', st);
    if (ct) p.set('customerType', ct);
    if (pg > 1) p.set('page', String(pg));
    setParams(p, { replace: true });
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await customersApi.list({
        search: search || undefined,
        status: status || undefined,
        customerType: customerType || undefined,
        page,
        limit: 10,
      });
      setItems(res.data.data.items);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load customers'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, customerType, search]);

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
        title="Customers"
        subtitle="CRM customer directory and follow-up tracking."
        actions={
          <Can permission="customer:create">
            <Link to="/customers/new">
              <Button>Add Customer</Button>
            </Link>
          </Can>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <Input
          placeholder="Search name, mobile, business..."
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
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </Select>
        <Select
          value={customerType}
          onChange={(e) => {
            setCustomerType(e.target.value);
            setPage(1);
            syncParams({ customerType: e.target.value, page: 1 });
          }}
        >
          <option value="">All types</option>
          <option value="RETAIL">Retail</option>
          <option value="WHOLESALE">Wholesale</option>
          <option value="DISTRIBUTOR">Distributor</option>
        </Select>
      </div>

      {loading ? <LoadingState label="Loading customers..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading && !error && items.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Try changing your search or filters."
          action={
            <Can permission="customer:create">
              <Link to="/customers/new">
                <Button>Add Customer</Button>
              </Link>
            </Can>
          }
        />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-white md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">{c.businessName}</td>
                    <td className="px-4 py-3">{c.mobile}</td>
                    <td className="px-4 py-3">{c.email || '—'}</td>
                    <td className="px-4 py-3">{c.customerType}</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={c.status === 'ACTIVE' ? 'success' : c.status === 'LEAD' ? 'info' : 'neutral'}
                      >
                        {c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{formatDate(c.followUpDate)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link to={`/customers/${c.id}`} className="text-brand-700 hover:underline">
                          View
                        </Link>
                        {can('customer:update') ? (
                          <Link to={`/customers/${c.id}/edit`} className="text-brand-700 hover:underline">
                            Edit
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((c) => (
              <div key={c.id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-sm text-ink-500">{c.businessName}</div>
                  </div>
                  <Badge tone={c.status === 'ACTIVE' ? 'success' : 'info'}>{c.status}</Badge>
                </div>
                <div className="mt-2 text-sm text-ink-700">{c.mobile}</div>
                <div className="mt-1 text-sm text-ink-500">{c.email || 'No email'}</div>
                <div className="mt-3 flex gap-3 text-sm">
                  <Link to={`/customers/${c.id}`} className="text-brand-700">
                    View
                  </Link>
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
