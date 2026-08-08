import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { productsApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Warehouse } from '../types';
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
} from '../components/ui';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  category: z.string().min(1, 'Category is required'),
  unitPrice: z.coerce.number().min(0, 'Price must be >= 0'),
  minimumStock: z.coerce.number().int().min(0, 'Minimum stock must be >= 0'),
  warehouseId: z.string().min(1, 'Warehouse is required'),
});

type FormValues = z.infer<typeof schema>;

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      unitPrice: 0,
      minimumStock: 0,
      warehouseId: '',
    },
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const w = await productsApi.warehouses();
      setWarehouses(w.data.data);
      if (!isEdit && w.data.data[0]) {
        reset((prev) => ({ ...prev, warehouseId: w.data.data[0].id }));
      }
      if (id) {
        const res = await productsApi.get(id);
        const p = res.data.data;
        reset({
          name: p.name,
          sku: p.sku,
          category: p.category,
          unitPrice: p.unitPrice,
          minimumStock: p.minimumStock,
          warehouseId: p.warehouseId,
        });
      }
    } catch (err) {
      setError(getErrorMessage(err, isEdit ? 'Unable to load product. Please try again.' : 'Unable to load warehouses. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id, isEdit]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (isEdit && id) {
        await productsApi.update(id, values);
        toast.success('Product updated');
      } else {
        await productsApi.create(values);
        toast.success('Product created');
      }
      navigate('/products');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to save product'));
    }
  };

  if (loading) return <LoadingState label={isEdit ? 'Loading product...' : 'Loading form...'} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader title={isEdit ? 'Edit Product' : 'Add Product'} />
      <Card className="max-w-3xl">
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label>Product Name</Label>
            <Input {...register('name')} />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label>SKU / Code</Label>
            <Input {...register('sku')} disabled={isEdit} />
            <FieldError message={errors.sku?.message} />
          </div>
          <div>
            <Label>Category</Label>
            <Input {...register('category')} />
            <FieldError message={errors.category?.message} />
          </div>
          <div>
            <Label>Unit Price</Label>
            <Input type="number" step="0.01" {...register('unitPrice')} />
            <FieldError message={errors.unitPrice?.message} />
          </div>
          <div>
            <Label>Minimum Stock Alert</Label>
            <Input type="number" {...register('minimumStock')} />
            <FieldError message={errors.minimumStock?.message} />
          </div>
          <div>
            <Label>Warehouse</Label>
            <Select {...register('warehouseId')}>
              <option value="">Select warehouse</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {w.location}
                </option>
              ))}
            </Select>
            <FieldError message={errors.warehouseId?.message} />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <Button disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Product'}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/products')}>
              Cancel
            </Button>
          </div>
        </form>
        <p className="mt-4 text-xs text-ink-500">
          Stock starts at 0. Use Stock IN to increase inventory and create a movement record.
        </p>
      </Card>
    </div>
  );
}
