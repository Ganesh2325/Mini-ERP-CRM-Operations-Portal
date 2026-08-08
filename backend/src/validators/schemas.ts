import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createCustomerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  mobile: z
    .string()
    .min(10, 'Mobile must be at least 10 digits')
    .regex(/^[0-9+\-\s()]+$/, 'Mobile number is invalid'),
  email: z.string().email('Valid email is required').optional().or(z.literal('')).transform((v) => v || undefined),
  businessName: z.string().min(1, 'Business name is required'),
  gstNumber: z.string().optional().or(z.literal('')).transform((v) => v || undefined),
  customerType: z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']),
  address: z.string().min(1, 'Address is required'),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE']).default('LEAD'),
  followUpDate: z
    .string()
    .optional()
    .or(z.literal(''))
    .transform((v) => v || undefined)
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), {
      message: 'Follow-up date must be a valid date',
    }),
  notes: z.string().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const createFollowUpSchema = z.object({
  note: z.string().min(1, 'Note is required'),
  followUpDate: z
    .string()
    .min(1, 'Follow-up date is required')
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: 'Follow-up date must be a valid date',
    }),
});

export const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  category: z.string().min(1, 'Category is required'),
  unitPrice: z.coerce.number().min(0, 'Price must be >= 0'),
  minimumStock: z.coerce.number().int().min(0, 'Minimum stock must be >= 0').default(0),
  warehouseId: z.string().min(1, 'Warehouse is required'),
});

export const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  sku: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  unitPrice: z.coerce.number().min(0).optional(),
  minimumStock: z.coerce.number().int().min(0).optional(),
  warehouseId: z.string().min(1).optional(),
});

export const createChallanSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Product is required'),
        quantity: z.coerce.number().int().positive('Quantity must be greater than 0'),
      })
    )
    .min(1, 'At least one product is required'),
});

export const createWarehouseStockInSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  reason: z.string().min(1),
});
