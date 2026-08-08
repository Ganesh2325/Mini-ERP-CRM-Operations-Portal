import { Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { getPagination, paginationMeta } from '../utils/pagination';

export async function writeAuditLog(input: {
  userId?: string | null;
  role?: Role | null;
  action: string;
  module: string;
  entityType?: string;
  entityId?: string;
  description: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        role: input.role ?? null,
        action: input.action,
        module: input.module,
        entityType: input.entityType,
        entityId: input.entityId,
        description: input.description,
        metadata: input.metadata,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error('Failed to write audit log', error);
  }
}

interface AuditFilters {
  search?: string;
  role?: string;
  module?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number | string;
  limit?: number | string;
}

export async function listAuditLogs(filters: AuditFilters) {
  const { page, limit, skip } = getPagination(filters.page, filters.limit);
  const where: Prisma.AuditLogWhereInput = {};

  if (filters.role && Object.values(Role).includes(filters.role as Role)) {
    where.role = filters.role as Role;
  }
  if (filters.module) {
    where.module = { equals: filters.module, mode: 'insensitive' };
  }
  if (filters.action) {
    where.action = { equals: filters.action, mode: 'insensitive' };
  }
  if (filters.search) {
    const q = filters.search.trim();
    where.OR = [
      { description: { contains: q, mode: 'insensitive' } },
      { entityId: { contains: q, mode: 'insensitive' } },
      { action: { contains: q, mode: 'insensitive' } },
      { module: { contains: q, mode: 'insensitive' } },
      { user: { name: { contains: q, mode: 'insensitive' } } },
      { user: { email: { contains: q, mode: 'insensitive' } } },
    ];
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

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return { items, meta: paginationMeta(total, page, limit) };
}

export async function getAuditLogById(id: string) {
  return prisma.auditLog.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });
}

export async function getRecentActivity(limit = 20, role?: Role) {
  return prisma.auditLog.findMany({
    where: role ? { role } : undefined,
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function getActivitySummary() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [totalToday, byRole] = await Promise.all([
    prisma.auditLog.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.auditLog.groupBy({
      by: ['role'],
      where: { createdAt: { gte: startOfDay }, role: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const roleCounts: Record<string, number> = {
    ADMIN: 0,
    SALES: 0,
    WAREHOUSE: 0,
    ACCOUNTS: 0,
  };
  for (const row of byRole) {
    if (row.role) roleCounts[row.role] = row._count._all;
  }

  return { totalToday, byRole: roleCounts };
}
