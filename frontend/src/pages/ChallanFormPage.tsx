import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { challansApi, customersApi, productsApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { Customer, Product } from '../types';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Label,
  LoadingState,
  Modal,
  PageHeader,
  Select,
} from '../components/ui';

interface LineItem {
  productId: string;
  quantity: number;
}

export default function ChallanFormPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [items, setItems] = useState<LineItem[]>([{ productId: '', quantity: 1 }]);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [c, p] = await Promise.all([
        customersApi.list({ limit: 100 }),
        productsApi.list({ limit: 100 }),
      ]);
      setCustomers(c.data.data.items);
      setProducts(p.data.data.items);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load form data. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [items]
  );

  const updateItem = (index: number, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const validate = () => {
    if (!customerId) {
      toast.error('Customer is required.');
      return false;
    }
    if (items.length === 0) {
      toast.error('At least one product is required.');
      return false;
    }
    for (const item of items) {
      if (!item.productId) {
        toast.error('Please select a product.');
        return false;
      }
      if (!item.quantity || item.quantity <= 0) {
        toast.error('Quantity must be greater than 0.');
        return false;
      }
    }
    const ids = items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) {
      toast.error('Duplicate products are not allowed.');
      return false;
    }
    return true;
  };

  const createDraft = async () => {
    if (!validate()) return null;
    setSaving(true);
    try {
      const res = await challansApi.create({
        customerId,
        items: items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity) })),
      });
      toast.success('Challan saved as draft');
      return res.data.data;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to create challan'));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const onSaveDraft = async () => {
    const challan = await createDraft();
    if (challan) navigate(`/challans/${challan.id}`);
  };

  const onConfirmClick = async () => {
    if (!validate()) return;
    setConfirmOpen(true);
  };

  const onConfirmSubmit = async () => {
    setConfirmOpen(false);
    const challan = await createDraft();
    if (!challan) return;

    setSaving(true);
    try {
      await challansApi.confirm(challan.id);
      toast.success('Challan confirmed and stock updated');
      navigate(`/challans/${challan.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to confirm challan'));
      navigate(`/challans/${challan.id}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading challan form..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (customers.length === 0 || products.length === 0) {
    return (
      <div>
        <PageHeader title="Create Sales Challan" subtitle="Draft does not reduce stock. Confirm does." />
        <EmptyState
          title={customers.length === 0 ? 'No customers found' : 'No products found'}
          description="Create the required records before issuing a sales challan."
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Create Sales Challan" subtitle="Draft does not reduce stock. Confirm does." />

      <Card className="max-w-4xl space-y-4">
        <div>
          <Label>Customer</Label>
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.businessName} — {c.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-3">
          <Label>Products</Label>
          {items.map((item, index) => {
            const product = products.find((p) => p.id === item.productId);
            return (
              <div key={index} className="grid gap-2 rounded-lg border border-line p-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <Select
                    value={item.productId}
                    onChange={(e) => updateItem(index, { productId: e.target.value })}
                  >
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku}) — Stock {p.currentStock}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="md:col-span-3">
                  <Input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                    placeholder="Quantity"
                  />
                </div>
                <div className="flex items-center gap-2 md:col-span-3">
                  <span className="text-xs text-ink-500">
                    {product ? `Avail: ${product.currentStock}` : '—'}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={items.length === 1}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            );
          })}
          <Button
            type="button"
            variant="secondary"
            onClick={() => setItems((prev) => [...prev, { productId: '', quantity: 1 }])}
          >
            + Add Product
          </Button>
        </div>

        <div className="rounded-lg bg-brand-50 px-3 py-2 text-sm font-medium text-brand-800">
          Total Quantity: {totalQuantity}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button disabled={saving} variant="secondary" onClick={() => void onSaveDraft()}>
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button disabled={saving} onClick={() => void onConfirmClick()}>
            Confirm Challan
          </Button>
        </div>
      </Card>

      <Modal
        open={confirmOpen}
        title="Confirm challan?"
        onClose={() => setConfirmOpen(false)}
      >
        <p className="text-sm text-ink-700">
          This action will reduce inventory for all products on the challan. Drafts do not reduce stock;
          confirmation does, atomically.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => void onConfirmSubmit()}>Confirm</Button>
        </div>
      </Modal>
    </div>
  );
}
