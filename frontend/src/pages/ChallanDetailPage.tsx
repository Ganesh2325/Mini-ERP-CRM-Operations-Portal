import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { challansApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Challan } from '../types';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
} from '../components/ui';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { Can } from '../components/Can';

export default function ChallanDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [challan, setChallan] = useState<Challan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await challansApi.get(id);
      setChallan(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load challan'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const onConfirm = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await challansApi.confirm(id);
      toast.success('Challan confirmed and stock updated');
      setConfirmOpen(false);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to confirm challan'));
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await challansApi.cancel(id);
      toast.success('Challan cancelled');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to cancel challan'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading challan..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!challan) return null;

  const customerName =
    'businessName' in challan.customer ? challan.customer.businessName : challan.customerId;

  return (
    <div>
      <PageHeader
        title={challan.challanNumber}
        subtitle="Historical product snapshot is preserved on challan items."
        actions={
          <div className="flex gap-2">
            <Link to="/challans">
              <Button variant="secondary">Back</Button>
            </Link>
            {can('challan:confirm') && challan.status === 'DRAFT' ? (
              <>
                <Can permission="challan:cancel">
                  <Button variant="secondary" disabled={busy} onClick={() => void onCancel()}>
                    Cancel Draft
                  </Button>
                </Can>
                <Button disabled={busy} onClick={() => setConfirmOpen(true)}>
                  Confirm Challan
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-ink-500">Status</dt>
              <dd className="mt-1">
                <Badge
                  tone={
                    challan.status === 'CONFIRMED'
                      ? 'success'
                      : challan.status === 'CANCELLED'
                        ? 'danger'
                        : 'info'
                  }
                >
                  {challan.status}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-ink-500">Customer</dt>
              <dd className="font-medium">{customerName}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Created By</dt>
              <dd className="font-medium">{challan.createdBy.name}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Created Date</dt>
              <dd className="font-medium">{formatDateTime(challan.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Total Quantity</dt>
              <dd className="font-medium">{challan.totalQuantity}</dd>
            </div>
          </dl>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Products</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="pb-2 pr-3">Product</th>
                  <th className="pb-2 pr-3">SKU</th>
                  <th className="pb-2 pr-3">Unit Price</th>
                  <th className="pb-2">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {challan.items.map((item) => (
                  <tr key={item.id} className="border-t border-line">
                    <td className="py-2 pr-3 font-medium">{item.productName}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{item.sku}</td>
                    <td className="py-2 pr-3">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink-500">
            Snapshot values remain fixed even if product master data changes later. Created {formatDate(challan.createdAt)}.
          </p>
        </Card>
      </div>

      <Modal open={confirmOpen} title="Confirm challan?" onClose={() => setConfirmOpen(false)}>
        <p className="text-sm text-ink-700">
          This action will reduce inventory. The operation is atomic — if any product has insufficient stock, nothing
          will change.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={() => void onConfirm()}>
            {busy ? 'Confirming...' : 'Confirm'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
