import { ChallanStatus, MovementType, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  ConflictError,
  InsufficientStockError,
  NotFoundError,
  ValidationError,
} from '../utils/errors';
import { getPagination, paginationMeta } from '../utils/pagination';
import { decimalToNumber } from '../utils/stock';
import { writeAuditLog } from './audit.service';

type Actor = { id: string; role: Role; name: string };

interface ChallanFilters {
  search?: string;
  status?: string;
  customerId?: string;
  from?: string;
  to?: string;
  page?: number | string;
  limit?: number | string;
}

function mapChallan<
  T extends {
    items?: Array<{ unitPrice: Prisma.Decimal }>;
  }
>(challan: T) {
  return {
    ...challan,
    items: challan.items?.map((item) => ({
      ...item,
      unitPrice: decimalToNumber(item.unitPrice),
    })),
  };
}

async function generateChallanNumber(tx: Prisma.TransactionClient): Promise<string> {
  const sequence = await tx.challanSequence.update({
    where: { id: 1 },
    data: { counter: { increment: 1 } },
  });

  return `CH-${String(sequence.counter).padStart(5, '0')}`;
}

export async function listChallans(filters: ChallanFilters) {
  const { page, limit, skip } = getPagination(filters.page, filters.limit);
  const where: Prisma.ChallanWhereInput = {};

  if (filters.search) {
    where.challanNumber = { contains: filters.search.trim(), mode: 'insensitive' };
  }

  if (
    filters.status &&
    Object.values(ChallanStatus).includes(filters.status as ChallanStatus)
  ) {
    where.status = filters.status as ChallanStatus;
  }

  if (filters.customerId) {
    where.customerId = filters.customerId;
  }

  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = new Date(filters.from);
    if (filters.to) {
      const toDate = new Date(filters.to);
      toDate.setHours(23, 59, 59, 999);
      where.createdAt.lte = toDate;
    }
  }

  const [total, challans] = await Promise.all([
    prisma.challan.count({ where }),
    prisma.challan.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, businessName: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        items: true,
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    items: challans.map(mapChallan),
    meta: paginationMeta(total, page, limit),
  };
}

export async function getChallanById(id: string) {
  const challan = await prisma.challan.findUnique({
    where: { id },
    include: {
      customer: true,
      createdBy: { select: { id: true, name: true, email: true } },
      items: true,
    },
  });

  if (!challan) throw new NotFoundError('Challan not found');
  return mapChallan(challan);
}

export async function createChallan(
  actor: Actor,
  data: {
    customerId: string;
    items: Array<{ productId: string; quantity: number }>;
  }
) {
  const customer = await prisma.customer.findUnique({ where: { id: data.customerId } });
  if (!customer) throw new NotFoundError('Customer not found');

  if (!data.items.length) {
    throw new ValidationError('At least one product is required');
  }

  const productIds = data.items.map((i) => i.productId);
  const uniqueIds = new Set(productIds);
  if (uniqueIds.size !== productIds.length) {
    throw new ValidationError('Duplicate products in challan items are not allowed');
  }

  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  if (products.length !== productIds.length) {
    throw new NotFoundError('One or more products not found');
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totalQuantity = data.items.reduce((sum, item) => sum + item.quantity, 0);

  const challan = await prisma.$transaction(async (tx) => {
    const challanNumber = await generateChallanNumber(tx);

    return tx.challan.create({
      data: {
        challanNumber,
        customerId: data.customerId,
        totalQuantity,
        status: ChallanStatus.DRAFT,
        createdById: actor.id,
        items: {
          create: data.items.map((item) => {
            const product = productMap.get(item.productId)!;
            return {
              productId: product.id,
              productName: product.name,
              sku: product.sku,
              unitPrice: product.unitPrice,
              quantity: item.quantity,
            };
          }),
        },
      },
      include: {
        customer: true,
        createdBy: { select: { id: true, name: true, email: true } },
        items: true,
      },
    });
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CREATE_CHALLAN',
    module: 'CHALLANS',
    entityType: 'Challan',
    entityId: challan.id,
    description: `${actor.name} created challan ${challan.challanNumber} for ${customer.businessName}`,
  });

  return mapChallan(challan);
}

/**
 * Atomic confirmation:
 * BEGIN → validate ALL stock → reduce ALL stock → create ALL movements → mark CONFIRMED → COMMIT
 * Any insufficient stock causes full rollback.
 */
export async function confirmChallan(id: string, actor: Actor) {
  const existing = await prisma.challan.findUnique({
    where: { id },
    include: { items: true, customer: true },
  });

  if (!existing) throw new NotFoundError('Challan not found');
  if (existing.status !== ChallanStatus.DRAFT) {
    throw new ConflictError(`Only DRAFT challans can be confirmed. Current status: ${existing.status}`);
  }

  if (!existing.items.length) {
    throw new ValidationError('Challan has no items');
  }

  const confirmed = await prisma.$transaction(
    async (tx) => {
      const productIds = existing.items.map((i) => i.productId);

      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));

      for (const item of existing.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new NotFoundError(`Product not found for challan item: ${item.productName}`);
        }
        if (product.currentStock < item.quantity) {
          throw new InsufficientStockError({
            productId: product.id,
            productName: product.name,
            available: product.currentStock,
            requested: item.quantity,
          });
        }
      }

      for (const item of existing.items) {
        const product = productMap.get(item.productId)!;

        const updated = await tx.product.update({
          where: { id: product.id },
          data: { currentStock: { decrement: item.quantity } },
        });

        if (updated.currentStock < 0) {
          throw new InsufficientStockError({
            productId: product.id,
            productName: product.name,
            available: product.currentStock,
            requested: item.quantity,
          });
        }

        await tx.stockMovement.create({
          data: {
            productId: product.id,
            quantity: item.quantity,
            movementType: MovementType.OUT,
            reason: `Sales Challan ${existing.challanNumber}`,
            createdById: actor.id,
          },
        });
      }

      return tx.challan.update({
        where: { id },
        data: { status: ChallanStatus.CONFIRMED },
        include: {
          customer: true,
          createdBy: { select: { id: true, name: true, email: true } },
          items: true,
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 5000,
      timeout: 15000,
    }
  );

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CONFIRM_CHALLAN',
    module: 'CHALLANS',
    entityType: 'Challan',
    entityId: confirmed.id,
    description: `${actor.name} confirmed challan ${confirmed.challanNumber}`,
    metadata: {
      customer: existing.customer.businessName,
      items: existing.items.map((i) => ({
        productName: i.productName,
        quantity: i.quantity,
      })),
    },
  });

  return mapChallan(confirmed);
}

export async function cancelChallan(id: string, actor: Actor) {
  const existing = await prisma.challan.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Challan not found');

  if (existing.status !== ChallanStatus.DRAFT) {
    throw new ConflictError(
      'Only DRAFT challans can be cancelled. Confirmed challan reversal is outside MVP scope.'
    );
  }

  const cancelled = await prisma.challan.update({
    where: { id },
    data: { status: ChallanStatus.CANCELLED },
    include: {
      customer: true,
      createdBy: { select: { id: true, name: true, email: true } },
      items: true,
    },
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CANCEL_CHALLAN',
    module: 'CHALLANS',
    entityType: 'Challan',
    entityId: cancelled.id,
    description: `${actor.name} cancelled challan ${cancelled.challanNumber}`,
  });

  return mapChallan(cancelled);
}
