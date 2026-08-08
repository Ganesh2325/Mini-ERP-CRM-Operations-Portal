import { ChallanStatus, MovementType, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ForbiddenError } from '../utils/errors';
import { getStockStatus, decimalToNumber } from '../utils/stock';
import { getActivitySummary, getRecentActivity } from './audit.service';

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function mapProductBrief<
  T extends { unitPrice: { toString(): string } | number; currentStock: number; minimumStock: number }
>(p: T) {
  return {
    ...p,
    unitPrice: decimalToNumber(p.unitPrice),
    stockStatus: getStockStatus(p.currentStock, p.minimumStock),
  };
}

export async function getDashboardForRole(role: Role, userId: string) {
  switch (role) {
    case Role.ADMIN:
      return getAdminDashboard();
    case Role.SALES:
      return getSalesDashboard(userId);
    case Role.WAREHOUSE:
      return getWarehouseDashboard();
    case Role.ACCOUNTS:
      return getAccountsDashboard();
    default:
      throw new ForbiddenError('Unknown role');
  }
}

async function getAdminDashboard() {
  const today = startOfToday();
  const products = await prisma.product.findMany({
    include: { warehouse: { select: { id: true, name: true } } },
  });
  const lowStock = products.filter((p) => p.currentStock > 0 && p.currentStock <= p.minimumStock);
  const outOfStock = products.filter((p) => p.currentStock <= 0);
  const totalInventoryQty = products.reduce((s, p) => s + p.currentStock, 0);

  const [
    totalCustomers,
    activeCustomers,
    newLeads,
    inactiveCustomers,
    totalProducts,
    draftChallans,
    confirmedChallans,
    cancelledChallans,
    totalUsers,
    activeUsers,
    roleGroups,
    stockInToday,
    stockOutToday,
    todaysChallans,
    confirmedQty,
    followUpsToday,
    overdueFollowUps,
    recentActivity,
    activitySummary,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { status: 'ACTIVE' } }),
    prisma.customer.count({ where: { status: 'LEAD' } }),
    prisma.customer.count({ where: { status: 'INACTIVE' } }),
    prisma.product.count(),
    prisma.challan.count({ where: { status: ChallanStatus.DRAFT } }),
    prisma.challan.count({ where: { status: ChallanStatus.CONFIRMED } }),
    prisma.challan.count({ where: { status: ChallanStatus.CANCELLED } }),
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    prisma.stockMovement.count({
      where: { movementType: MovementType.IN, createdAt: { gte: today } },
    }),
    prisma.stockMovement.count({
      where: { movementType: MovementType.OUT, createdAt: { gte: today } },
    }),
    prisma.challan.count({ where: { createdAt: { gte: today } } }),
    prisma.challan.aggregate({
      where: { status: ChallanStatus.CONFIRMED },
      _sum: { totalQuantity: true },
    }),
    prisma.followUp.count({
      where: {
        followUpDate: {
          gte: today,
          lte: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
        },
      },
    }),
    prisma.followUp.count({ where: { followUpDate: { lt: today } } }),
    getRecentActivity(15),
    getActivitySummary(),
  ]);

  const roleDistribution = Object.values(Role).map((r) => ({
    role: r,
    count: roleGroups.find((g) => g.role === r)?._count._all ?? 0,
  }));

  return {
    role: 'ADMIN',
    workspace: 'Executive Operations Command Center',
    metrics: {
      totalCustomers,
      activeCustomers,
      newLeads,
      inactiveCustomers,
      totalProducts,
      lowStockProducts: lowStock.length,
      outOfStockProducts: outOfStock.length,
      totalInventoryQuantity: totalInventoryQty,
      draftChallans,
      confirmedChallans,
      cancelledChallans,
      totalUsers,
      activeUsers,
      followUpsToday,
      overdueFollowUps,
      stockInToday,
      stockOutToday,
      todaysChallans,
      totalQuantitySold: confirmedQty._sum.totalQuantity ?? 0,
      todaysActivity: activitySummary.totalToday,
    },
    roleDistribution,
    activityByRole: activitySummary.byRole,
    lowStockProducts: lowStock.slice(0, 8).map(mapProductBrief),
    recentActivity,
  };
}

async function getSalesDashboard(userId: string) {
  const today = startOfToday();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    myCustomers,
    activeLeads,
    followUpsToday,
    overdueFollowUps,
    draftChallans,
    confirmedChallans,
    todayQty,
    monthQty,
    recentChallans,
    upcomingFollowUps,
    pipeline,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { status: 'LEAD' } }),
    prisma.followUp.count({
      where: {
        followUpDate: {
          gte: today,
          lte: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
        },
      },
    }),
    prisma.followUp.count({ where: { followUpDate: { lt: today } } }),
    prisma.challan.count({ where: { status: ChallanStatus.DRAFT, createdById: userId } }),
    prisma.challan.count({ where: { status: ChallanStatus.CONFIRMED, createdById: userId } }),
    prisma.challan.aggregate({
      where: {
        status: ChallanStatus.CONFIRMED,
        createdById: userId,
        updatedAt: { gte: today },
      },
      _sum: { totalQuantity: true },
    }),
    prisma.challan.aggregate({
      where: {
        status: ChallanStatus.CONFIRMED,
        createdById: userId,
        updatedAt: { gte: monthStart },
      },
      _sum: { totalQuantity: true },
    }),
    prisma.challan.findMany({
      where: { createdById: userId },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, businessName: true } },
      },
    }),
    prisma.followUp.findMany({
      where: { followUpDate: { gte: today } },
      take: 6,
      orderBy: { followUpDate: 'asc' },
      include: {
        customer: { select: { id: true, name: true, businessName: true } },
      },
    }),
    Promise.all([
      prisma.customer.count({ where: { status: 'LEAD' } }),
      prisma.customer.count({ where: { status: 'ACTIVE' } }),
      prisma.followUp.count({ where: { followUpDate: { gte: today } } }),
      prisma.challan.count({ where: { status: ChallanStatus.DRAFT } }),
      prisma.challan.count({ where: { status: ChallanStatus.CONFIRMED } }),
    ]),
  ]);

  return {
    role: 'SALES',
    workspace: 'Sales Challan Command Center',
    metrics: {
      myCustomers,
      activeLeads,
      followUpsToday,
      overdueFollowUps,
      draftChallans,
      confirmedChallans,
      todaysSalesQuantity: todayQty._sum.totalQuantity ?? 0,
      monthlySalesQuantity: monthQty._sum.totalQuantity ?? 0,
    },
    pipeline: {
      leads: pipeline[0],
      activeCustomers: pipeline[1],
      followUps: pipeline[2],
      draftChallans: pipeline[3],
      confirmed: pipeline[4],
    },
    recentChallans,
    upcomingFollowUps,
  };
}

async function getWarehouseDashboard() {
  const today = startOfToday();
  const products = await prisma.product.findMany({
    include: { warehouse: { select: { id: true, name: true } } },
  });
  const healthy = products.filter((p) => p.currentStock > p.minimumStock);
  const lowStock = products.filter((p) => p.currentStock > 0 && p.currentStock <= p.minimumStock);
  const outOfStock = products.filter((p) => p.currentStock <= 0);
  const totalStock = products.reduce((s, p) => s + p.currentStock, 0);

  const [stockInToday, stockOutToday, recentMovements, confirmedChallans] = await Promise.all([
    prisma.stockMovement.count({
      where: { movementType: MovementType.IN, createdAt: { gte: today } },
    }),
    prisma.stockMovement.count({
      where: { movementType: MovementType.OUT, createdAt: { gte: today } },
    }),
    prisma.stockMovement.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        createdBy: { select: { id: true, name: true } },
      },
    }),
    prisma.challan.findMany({
      where: { status: ChallanStatus.CONFIRMED },
      take: 5,
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: { select: { id: true, businessName: true } },
        items: true,
      },
    }),
  ]);

  const healthPercent =
    products.length === 0 ? 100 : Math.round((healthy.length / products.length) * 100);

  return {
    role: 'WAREHOUSE',
    workspace: 'Inventory Command Center',
    metrics: {
      totalProducts: products.length,
      totalStockUnits: totalStock,
      lowStockItems: lowStock.length,
      outOfStockItems: outOfStock.length,
      stockInToday,
      stockOutToday,
      pendingInventoryAlerts: lowStock.length + outOfStock.length,
    },
    inventoryHealth: {
      percent: healthPercent,
      healthy: healthy.length,
      lowStock: lowStock.length,
      outOfStock: outOfStock.length,
    },
    lowStockProducts: lowStock.slice(0, 10).map(mapProductBrief),
    outOfStockProducts: outOfStock.slice(0, 10).map(mapProductBrief),
    recentMovements,
    confirmedChallans,
  };
}

async function getAccountsDashboard() {
  const today = startOfToday();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    totalCustomers,
    newLeads,
    activeCustomers,
    inactiveCustomers,
    followUpsToday,
    overdueFollowUps,
    customersThisMonth,
    confirmedChallans,
    intelligence,
    overdueList,
    todayFollowUps,
    typeGroups,
  ] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { status: 'LEAD' } }),
    prisma.customer.count({ where: { status: 'ACTIVE' } }),
    prisma.customer.count({ where: { status: 'INACTIVE' } }),
    prisma.followUp.count({
      where: {
        followUpDate: {
          gte: today,
          lte: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
        },
      },
    }),
    prisma.followUp.count({ where: { followUpDate: { lt: today } } }),
    prisma.customer.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.challan.count({ where: { status: ChallanStatus.CONFIRMED } }),
    prisma.customer.findMany({
      take: 8,
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { challans: true, followUps: true } },
        challans: {
          where: { status: ChallanStatus.CONFIRMED },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    }),
    prisma.followUp.findMany({
      where: { followUpDate: { lt: today } },
      take: 6,
      orderBy: { followUpDate: 'asc' },
      include: {
        customer: { select: { id: true, name: true, businessName: true } },
      },
    }),
    prisma.followUp.findMany({
      where: {
        followUpDate: {
          gte: today,
          lte: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
        },
      },
      take: 6,
      include: {
        customer: { select: { id: true, name: true, businessName: true } },
      },
    }),
    prisma.customer.groupBy({ by: ['customerType'], _count: { _all: true } }),
  ]);

  const customerIntelligence = await Promise.all(
    intelligence.map(async (c) => {
      const qty = await prisma.challan.aggregate({
        where: { customerId: c.id, status: ChallanStatus.CONFIRMED },
        _sum: { totalQuantity: true },
      });
      return {
        id: c.id,
        name: c.name,
        businessName: c.businessName,
        customerType: c.customerType,
        status: c.status,
        followUpDate: c.followUpDate,
        totalChallans: c._count.challans,
        totalFollowUps: c._count.followUps,
        totalQuantityPurchased: qty._sum.totalQuantity ?? 0,
        lastTransaction: c.challans[0] ?? null,
      };
    })
  );

  return {
    role: 'ACCOUNTS',
    workspace: 'Customer CRM & Business Records',
    metrics: {
      totalCustomers,
      newLeads,
      activeCustomers,
      inactiveCustomers,
      followUpsToday,
      overdueFollowUps,
      customersAddedThisMonth: customersThisMonth,
      confirmedChallans,
    },
    customerTypeDistribution: typeGroups.map((g) => ({
      type: g.customerType,
      count: g._count._all,
    })),
    customerIntelligence,
    overdueFollowUpsList: overdueList,
    todaysFollowUps: todayFollowUps,
  };
}
