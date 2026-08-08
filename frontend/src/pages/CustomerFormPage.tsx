import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { customersApi } from '../services';
import { getErrorMessage } from '../services/api';
import {
  Button,
  Card,
  ErrorState,
  FieldError,
  Input,
  Label,
  LoadingState,
  PageHeader,
  Select,
  TextArea,
} from '../components/ui';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  mobile: z.string().min(10, 'Mobile must be at least 10 digits'),
  email: z.string().email('Valid email is required').or(z.literal('')).optional(),
  businessName: z.string().min(1, 'Business name is required'),
  gstNumber: z.string().optional(),
  customerType: z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']),
  address: z.string().min(1, 'Address is required'),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE']),
  followUpDate: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function CustomerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerType: 'RETAIL',
      status: 'LEAD',
      email: '',
      gstNumber: '',
      notes: '',
      followUpDate: '',
    },
  });

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await customersApi.get(id);
      const c = res.data.data;
      reset({
        name: c.name,
        mobile: c.mobile,
        email: c.email ?? '',
        businessName: c.businessName,
        gstNumber: c.gstNumber ?? '',
        customerType: c.customerType,
        address: c.address,
        status: c.status,
        followUpDate: c.followUpDate ? c.followUpDate.slice(0, 10) : '',
        notes: c.notes ?? '',
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load customer. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        email: values.email || undefined,
        gstNumber: values.gstNumber || undefined,
        followUpDate: values.followUpDate
          ? new Date(values.followUpDate).toISOString()
          : undefined,
      };

      if (isEdit && id) {
        await customersApi.update(id, payload);
        toast.success('Customer updated');
        navigate(`/customers/${id}`);
      } else {
        const res = await customersApi.create(payload);
        toast.success('Customer created');
        navigate(`/customers/${res.data.data.id}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to save customer'));
    }
  };

  if (loading) return <LoadingState label="Loading customer..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title={isEdit ? 'Edit Customer' : 'Add Customer'} />
      <Card className="max-w-3xl">
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label>Customer Name</Label>
            <Input {...register('name')} />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label>Mobile</Label>
            <Input {...register('mobile')} />
            <FieldError message={errors.mobile?.message} />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" {...register('email')} />
            <FieldError message={errors.email?.message} />
          </div>
          <div>
            <Label>Business Name</Label>
            <Input {...register('businessName')} />
            <FieldError message={errors.businessName?.message} />
          </div>
          <div>
            <Label>GST Number (optional)</Label>
            <Input {...register('gstNumber')} />
          </div>
          <div>
            <Label>Customer Type</Label>
            <Select {...register('customerType')}>
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select {...register('status')}>
              <option value="LEAD">Lead</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </div>
          <div>
            <Label>Follow-up Date</Label>
            <Input type="date" {...register('followUpDate')} />
          </div>
          <div className="md:col-span-2">
            <Label>Address</Label>
            <TextArea rows={3} {...register('address')} />
            <FieldError message={errors.address?.message} />
          </div>
          <div className="md:col-span-2">
            <Label>Notes</Label>
            <TextArea rows={3} {...register('notes')} />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <Button disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Customer'}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
