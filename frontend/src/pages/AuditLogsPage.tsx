import { useEffect, useState } from 'react';
import { auditApi, type AuditLog } from '../services';
import { getErrorMessage } from '../services/api';
import type { PaginationMeta } from '../types';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  Select,
} from '../components/ui';
import { formatDateTime } from '../utils/format';

export default function AuditLogsPage() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [module, setModule] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditApi.list({
        search: search || undefined,
        role: role || undefined,
        module: module || undefined,
        action: action || undefined,
        page,
        limit: 15,
      });
      setItems(res.data.data.items);
      setMeta(res.data.data.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load audit logs'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    void load();
  }, [page, role, module, action, search]);

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle="Cross-role operational activity and mutation history." />

      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <Input
          placeholder="Search user, challan, action..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Select value={role} onChange={(e) => { setPage(1); setRole(e.target.value); }}>
          <option value="">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="SALES">Sales</option>
          <option value="WAREHOUSE">Warehouse</option>
          <option value="ACCOUNTS">Accounts</option>
        </Select>
        <Select value={module} onChange={(e) => { setPage(1); setModule(e.target.value); }}>
          <option value="">All modules</option>
          <option value="CUSTOMERS">Customers</option>
          <option value="PRODUCTS">Products</option>
          <option value="INVENTORY">Inventory</option>
          <option value="CHALLANS">Challans</option>
          <option value="USERS">Users</option>
          <option value="AUTH">Auth</option>
        </Select>
        <Select value={action} onChange={(e) => { setPage(1); setAction(e.target.value); }}>
          <option value="">All actions</option>
          <option value="LOGIN">Login</option>
          <option value="CREATE_CUSTOMER">Create Customer</option>
          <option value="CREATE_CHALLAN">Create Challan</option>
          <option value="CONFIRM_CHALLAN">Confirm Challan</option>
          <option value="STOCK_IN">Stock IN</option>
          <option value="CREATE_PRODUCT">Create Product</option>
        </Select>
      </div>

      {loading ? <LoadingState label="Loading audit logs..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && items.length === 0 ? (
        <EmptyState title="No activity recorded yet" />
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <>
          <div className="space-y-2">
            {items.map((log) => (
              <Card key={log.id} className="cursor-pointer hover:bg-brand-50" >
                <button className="w-full text-left" onClick={() => setSelected(log)}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium">{log.description}</div>
                    <Badge tone="info">{log.action}</Badge>
                  </div>
                  <div className="mt-1 text-xs text-ink-500">
                    {log.user?.name ?? 'System'} · {log.role} · {log.module} · {formatDateTime(log.createdAt)}
                  </div>
                </button>
              </Card>
            ))}
          </div>
          <Pagination page={meta.page} totalPages={meta.totalPages} onChange={setPage} />
        </>
      ) : null}

      <Modal open={Boolean(selected)} title="Activity Details" onClose={() => setSelected(null)}>
        {selected ? (
          <dl className="space-y-2 text-sm">
            <div><dt className="text-ink-500">User</dt><dd className="font-medium">{selected.user?.name}</dd></div>
            <div><dt className="text-ink-500">Role</dt><dd className="font-medium">{selected.role}</dd></div>
            <div><dt className="text-ink-500">Action</dt><dd className="font-medium">{selected.action}</dd></div>
            <div><dt className="text-ink-500">Module</dt><dd className="font-medium">{selected.module}</dd></div>
            <div><dt className="text-ink-500">Entity</dt><dd className="font-medium">{selected.entityId || '—'}</dd></div>
            <div><dt className="text-ink-500">Description</dt><dd className="font-medium">{selected.description}</dd></div>
            <div><dt className="text-ink-500">Timestamp</dt><dd className="font-medium">{formatDateTime(selected.createdAt)}</dd></div>
            {selected.metadata ? (
              <div>
                <dt className="text-ink-500">Metadata</dt>
                <dd className="mt-1 overflow-auto rounded bg-slate-50 p-2 font-mono text-xs">
                  {JSON.stringify(selected.metadata, null, 2)}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}
