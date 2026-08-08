import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { productsApi, stockApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Product } from '../types';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FieldError,
  Input,
  Label,
  LoadingState,
  PageHeader,
  Select,
} from '../components/ui';

const schema = z.object({
  productId: z.string().min(1, 'Product is required'),
  quantity: z.coerce.number().int().positive('Quantity must be greater than 0'),
  reason: z.string().min(1, 'Reason is required'),
});

type FormValues = z.infer<typeof schema>;

export default function StockInPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: 1, reason: 'New Purchase' },
  });

  const selectedId = watch('productId');
  const selected = products.find((p) => p.id === selectedId);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await productsApi.list({ limit: 100 });
      setProducts(res.data.data.items);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load products. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onSubmit = async (values: FormValues) => {
    try {
      await stockApi.stockIn(values);
      toast.success('Stock increased and movement logged');
      navigate('/stock');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to add stock'));
    }
  };

  return (
    <div>
      <PageHeader title="Stock IN" subtitle="Controlled inventory intake for warehouse operations." />
      {loading ? <LoadingState label="Loading products..." /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && products.length === 0 ? (
        <EmptyState title="No products found" description="Create a product before recording stock IN." />
      ) : null}
      {!loading && !error && products.length > 0 ? (
        <Card className="max-w-xl space-y-4">
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div>
              <Label>Product</Label>
              <Select {...register('productId')}>
                <option value="">Select product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — Stock {p.currentStock}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.productId?.message} />
            </div>
            {selected ? (
              <div className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
                Current stock: <strong>{selected.currentStock}</strong> · Warehouse:{' '}
                <strong>{selected.warehouse?.name ?? '—'}</strong>
              </div>
            ) : null}
            <div>
              <Label>Quantity</Label>
              <Input type="number" min={1} {...register('quantity')} />
              <FieldError message={errors.quantity?.message} />
            </div>
            <div>
              <Label>Reason</Label>
              <Input {...register('reason')} placeholder="New Purchase / Purchase Receipt" />
              <FieldError message={errors.reason?.message} />
            </div>
            <div className="flex gap-2">
              <Button disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Add Stock'}</Button>
              <Button type="button" variant="secondary" onClick={() => navigate('/stock')}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
