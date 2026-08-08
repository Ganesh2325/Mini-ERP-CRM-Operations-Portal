import { MovementType, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { NotFoundError, ValidationError } from '../utils/errors';
import { getPagination, paginationMeta } from '../utils/pagination';
import { decimalToNumber } from '../utils/stock';
import { writeAuditLog } from './audit.service';

type Actor = { id: string; role: Role; name: string };

interface MovementFilters {
  productId?: string;
  movementType?: string;
  from?: string;
  to?: string;
  page?: number | string;
  limit?: number | string;
}

export async function listStockMovements(filters: MovementFilters) {
  const { page, limit, skip } = getPagination(filters.page, filters.limit);
  const where: Prisma.StockMovementWhereInput = {};

  if (filters.productId) {
    where.productId = filters.productId;
  }

  if (
    filters.movementType &&
    Object.values(MovementType).includes(filters.movementType as MovementType)
  ) {
    where.movementType = filters.movementType as MovementType;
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

  const [total, movements] = await Promise.all([
    prisma.stockMovement.count({ where }),
    prisma.stockMovement.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, sku: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    items: movements,
    meta: paginationMeta(total, page, limit),
  };
}

/**
 * Controlled stock IN only (warehouse/admin). Never expose arbitrary stock set from FE.
 */
export async function addStockIn(
  productId: string,
  quantity: number,
  reason: string,
  actor: Actor
) {
  if (quantity <= 0) {
    throw new ValidationError('Quantity must be greater than 0');
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new NotFoundError('Product not found');

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id: productId },
      data: { currentStock: { increment: quantity } },
    });

    const movement = await tx.stockMovement.create({
      data: {
        productId,
        quantity,
        movementType: MovementType.IN,
        reason,
        createdById: actor.id,
      },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    return {
      product: {
        ...updated,
        unitPrice: decimalToNumber(updated.unitPrice),
      },
      movement,
    };
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'STOCK_IN',
    module: 'INVENTORY',
    entityType: 'Product',
    entityId: productId,
    description: `${actor.name} stock IN ${quantity} × ${product.name}`,
    metadata: { quantity, reason },
  });

  return result;
}
