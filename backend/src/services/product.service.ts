import { Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ConflictError, NotFoundError } from '../utils/errors';
import { getPagination, paginationMeta } from '../utils/pagination';
import { getStockStatus, decimalToNumber } from '../utils/stock';
import { writeAuditLog } from './audit.service';

type Actor = { id: string; role: Role; name: string };

interface ProductFilters {
  search?: string;
  category?: string;
  warehouseId?: string;
  lowStock?: string;
  page?: number | string;
  limit?: number | string;
}

function mapProduct<
  T extends { unitPrice: Prisma.Decimal; currentStock: number; minimumStock: number }
>(product: T) {
  return {
    ...product,
    unitPrice: decimalToNumber(product.unitPrice),
    stockStatus: getStockStatus(product.currentStock, product.minimumStock),
  };
}

export async function listProducts(filters: ProductFilters) {
  const { page, limit, skip } = getPagination(filters.page, filters.limit);

  const baseWhere: Prisma.ProductWhereInput = {};

  if (filters.search) {
    const q = filters.search.trim();
    baseWhere.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { sku: { contains: q, mode: 'insensitive' } },
      { category: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (filters.category) {
    baseWhere.category = { equals: filters.category, mode: 'insensitive' };
  }

  if (filters.warehouseId) {
    baseWhere.warehouseId = filters.warehouseId;
  }

  if (filters.lowStock === 'true') {
    const all = await prisma.product.findMany({
      where: baseWhere,
      include: { warehouse: true },
      orderBy: { name: 'asc' },
    });

    const lowStockProducts = all.filter((p) => p.currentStock <= p.minimumStock);
    const total = lowStockProducts.length;
    const products = lowStockProducts.slice(skip, skip + limit);

    return {
      items: products.map(mapProduct),
      meta: paginationMeta(total, page, limit),
    };
  }

  const [total, products] = await Promise.all([
    prisma.product.count({ where: baseWhere }),
    prisma.product.findMany({
      where: baseWhere,
      include: { warehouse: true },
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  return {
    items: products.map(mapProduct),
    meta: paginationMeta(total, page, limit),
  };
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { warehouse: true },
  });

  if (!product) throw new NotFoundError('Product not found');
  return mapProduct(product);
}

export async function createProduct(
  data: {
    name: string;
    sku: string;
    category: string;
    unitPrice: number;
    minimumStock: number;
    warehouseId: string;
  },
  actor: Actor
) {
  const warehouse = await prisma.warehouse.findUnique({ where: { id: data.warehouseId } });
  if (!warehouse) throw new NotFoundError('Warehouse not found');

  const existing = await prisma.product.findUnique({ where: { sku: data.sku.toUpperCase() } });
  if (existing) throw new ConflictError('SKU already exists');

  const product = await prisma.product.create({
    data: {
      name: data.name,
      sku: data.sku.toUpperCase(),
      category: data.category,
      unitPrice: data.unitPrice,
      currentStock: 0,
      minimumStock: data.minimumStock,
      warehouseId: data.warehouseId,
      createdById: actor.id,
      updatedById: actor.id,
    },
    include: { warehouse: true },
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CREATE_PRODUCT',
    module: 'PRODUCTS',
    entityType: 'Product',
    entityId: product.id,
    description: `${actor.name} created product ${product.name} (${product.sku})`,
  });

  return mapProduct(product);
}

export async function updateProduct(
  id: string,
  data: Partial<{
    name: string;
    sku: string;
    category: string;
    unitPrice: number;
    minimumStock: number;
    warehouseId: string;
  }>,
  actor: Actor
) {
  await getProductById(id);

  if (data.sku) {
    const existing = await prisma.product.findFirst({
      where: { sku: data.sku.toUpperCase(), NOT: { id } },
    });
    if (existing) throw new ConflictError('SKU already exists');
  }

  if (data.warehouseId) {
    const warehouse = await prisma.warehouse.findUnique({ where: { id: data.warehouseId } });
    if (!warehouse) throw new NotFoundError('Warehouse not found');
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...data,
      sku: data.sku ? data.sku.toUpperCase() : undefined,
      updatedById: actor.id,
    },
    include: { warehouse: true },
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'UPDATE_PRODUCT',
    module: 'PRODUCTS',
    entityType: 'Product',
    entityId: product.id,
    description: `${actor.name} updated product ${product.name}`,
  });

  return mapProduct(product);
}

export async function listWarehouses() {
  return prisma.warehouse.findMany({ orderBy: { name: 'asc' } });
}

export async function listCategories() {
  const rows = await prisma.product.findMany({
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  });
  return rows.map((r) => r.category);
}
