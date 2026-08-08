import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { customersApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Customer } from '../types';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  FieldError,
  Input,
  Label,
  LoadingState,
  PageHeader,
  TextArea,
} from '../components/ui';
import { formatDate, formatDateTime } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { Can } from '../components/Can';

const followUpSchema = z.object({
  note: z.string().min(1, 'Note is required'),
  followUpDate: z.string().min(1, 'Follow-up date is required'),
});

type FollowUpForm = z.infer<typeof followUpSchema>;

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FollowUpForm>({
    resolver: zodResolver(followUpSchema),
  });

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await customersApi.get(id);
      setCustomer(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load customer'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const onAddFollowUp = async (values: FollowUpForm) => {
    if (!id) return;
    try {
      await customersApi.createFollowUp(id, {
        note: values.note,
        followUpDate: new Date(values.followUpDate).toISOString(),
      });
      toast.success('Follow-up added');
      reset({ note: '', followUpDate: '' });
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to add follow-up'));
    }
  };

  if (loading) return <LoadingState label="Loading customer..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!customer) return null;

  return (
    <div>
      <PageHeader
        title={customer.businessName}
        subtitle={customer.name}
        actions={
          <div className="flex gap-2">
            <Can permission="challan:create">
              <Link to="/challans/new">
                <Button>Create Challan</Button>
              </Link>
            </Can>
            <Can permission="customer:update">
              <Link to={`/customers/${customer.id}/edit`}>
                <Button variant="secondary">Edit</Button>
              </Link>
            </Can>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Customer Information</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-ink-500">Name</dt>
              <dd className="font-medium">{customer.name}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Mobile</dt>
              <dd className="font-medium">{customer.mobile}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Email</dt>
              <dd className="font-medium">{customer.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Status</dt>
              <dd>
                <Badge tone={customer.status === 'ACTIVE' ? 'success' : 'info'}>{customer.status}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-ink-500">Type</dt>
              <dd className="font-medium">{customer.customerType}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Follow-up Date</dt>
              <dd className="font-medium">{formatDate(customer.followUpDate)}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Business Information</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-ink-500">Business Name</dt>
              <dd className="font-medium">{customer.businessName}</dd>
            </div>
            <div>
              <dt className="text-ink-500">GST Number</dt>
              <dd className="font-medium">{customer.gstNumber || '—'}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Address</dt>
              <dd className="font-medium">{customer.address}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Notes</dt>
              <dd className="font-medium">{customer.notes || '—'}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {customer.intelligence ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Customer Intelligence</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-ink-500">Total Challans</dt>
                <dd className="font-medium">{customer.intelligence.totalChallans}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Total Qty Purchased</dt>
                <dd className="font-medium">{customer.intelligence.totalQuantityPurchased}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Follow-ups</dt>
                <dd className="font-medium">{customer.intelligence.totalFollowUps}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Created By</dt>
                <dd className="font-medium">{customer.createdBy?.name || '—'}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">CRM Timeline</h2>
            <div className="space-y-3">
              {(customer.followUps ?? []).slice(0, 5).map((f) => (
                <div key={f.id} className="border-l-2 border-brand-500 pl-3">
                  <div className="text-xs text-ink-500">{formatDate(f.followUpDate)}</div>
                  <div className="text-sm">Follow-up: {f.note}</div>
                </div>
              ))}
              {(customer.challans ?? []).slice(0, 3).map((c) => (
                <div key={c.id} className="border-l-2 border-line pl-3">
                  <div className="text-xs text-ink-500">{formatDate(c.createdAt)}</div>
                  <div className="text-sm">
                    Challan {c.challanNumber} · {c.status}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Follow-up History</h2>
          {customer.followUps && customer.followUps.length > 0 ? (
            <div className="space-y-3">
              {customer.followUps.map((f) => (
                <div key={f.id} className="rounded-lg border border-line p-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-500">
                    <span>{formatDate(f.followUpDate)}</span>
                    <span>{f.createdBy.name}</span>
                  </div>
                  <p className="mt-1 text-sm">{f.note}</p>
                  <p className="mt-1 text-xs text-ink-500">Logged {formatDateTime(f.createdAt)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-500">No follow-ups yet.</p>
          )}
        </Card>

        {can('followup:create') ? (
          <Card>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Add Follow-up</h2>
            <form className="space-y-3" onSubmit={handleSubmit(onAddFollowUp)}>
              <div>
                <Label>Follow-up Date</Label>
                <Input type="date" {...register('followUpDate')} />
                <FieldError message={errors.followUpDate?.message} />
              </div>
              <div>
                <Label>Note</Label>
                <TextArea rows={4} {...register('note')} />
                <FieldError message={errors.note?.message} />
              </div>
              <Button disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Add Follow-up'}</Button>
            </form>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
