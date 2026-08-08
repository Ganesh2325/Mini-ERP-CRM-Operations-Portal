import { CustomerStatus, CustomerType, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { NotFoundError } from '../utils/errors';
import { getPagination, paginationMeta } from '../utils/pagination';
import { writeAuditLog } from './audit.service';

interface CustomerFilters {
  search?: string;
  status?: string;
  customerType?: string;
  page?: number | string;
  limit?: number | string;
}

type Actor = { id: string; role: Role; name: string };

export async function listCustomers(filters: CustomerFilters) {
  const { page, limit, skip } = getPagination(filters.page, filters.limit);
  const where: Prisma.CustomerWhereInput = {};

  if (filters.search) {
    const q = filters.search.trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { mobile: { contains: q, mode: 'insensitive' } },
      { businessName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (filters.status && Object.values(CustomerStatus).includes(filters.status as CustomerStatus)) {
    where.status = filters.status as CustomerStatus;
  }

  if (
    filters.customerType &&
    Object.values(CustomerType).includes(filters.customerType as CustomerType)
  ) {
    where.customerType = filters.customerType as CustomerType;
  }

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        createdBy: { select: { id: true, name: true } },
        _count: { select: { challans: true, followUps: true } },
      },
    }),
  ]);

  return { items: customers, meta: paginationMeta(total, page, limit) };
}

export async function getCustomerById(id: string) {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      followUps: {
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      challans: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          createdBy: { select: { id: true, name: true } },
          items: true,
        },
      },
      createdBy: { select: { id: true, name: true, role: true } },
      updatedBy: { select: { id: true, name: true, role: true } },
      _count: { select: { challans: true, followUps: true } },
    },
  });

  if (!customer) throw new NotFoundError('Customer not found');

  const confirmed = await prisma.challan.findMany({
    where: { customerId: id, status: 'CONFIRMED' },
    select: { totalQuantity: true },
  });
  const totalQuantityPurchased = confirmed.reduce((s, c) => s + c.totalQuantity, 0);

  return {
    ...customer,
    intelligence: {
      totalChallans: customer._count.challans,
      totalFollowUps: customer._count.followUps,
      totalQuantityPurchased,
      lastTransaction: customer.challans[0] ?? null,
    },
  };
}

export async function createCustomer(
  data: {
    name: string;
    mobile: string;
    email?: string;
    businessName: string;
    gstNumber?: string;
    customerType: CustomerType;
    address: string;
    status?: CustomerStatus;
    followUpDate?: string;
    notes?: string;
  },
  actor: Actor
) {
  const customer = await prisma.customer.create({
    data: {
      name: data.name,
      mobile: data.mobile,
      email: data.email,
      businessName: data.businessName,
      gstNumber: data.gstNumber,
      customerType: data.customerType,
      address: data.address,
      status: data.status ?? CustomerStatus.LEAD,
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      notes: data.notes,
      createdById: actor.id,
      updatedById: actor.id,
    },
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CREATE_CUSTOMER',
    module: 'CUSTOMERS',
    entityType: 'Customer',
    entityId: customer.id,
    description: `${actor.name} created customer ${customer.businessName}`,
  });

  return customer;
}

export async function updateCustomer(
  id: string,
  data: Partial<{
    name: string;
    mobile: string;
    email: string;
    businessName: string;
    gstNumber: string;
    customerType: CustomerType;
    address: string;
    status: CustomerStatus;
    followUpDate: string;
    notes: string;
  }>,
  actor: Actor
) {
  await getCustomerById(id);

  const customer = await prisma.customer.update({
    where: { id },
    data: {
      ...data,
      followUpDate:
        data.followUpDate === undefined
          ? undefined
          : data.followUpDate
            ? new Date(data.followUpDate)
            : null,
      updatedById: actor.id,
    },
  });

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'UPDATE_CUSTOMER',
    module: 'CUSTOMERS',
    entityType: 'Customer',
    entityId: customer.id,
    description: `${actor.name} updated customer ${customer.businessName}`,
  });

  return customer;
}

export async function listFollowUps(customerId: string) {
  await getCustomerById(customerId);
  return prisma.followUp.findMany({
    where: { customerId },
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listAllFollowUps(filters: {
  bucket?: string;
  search?: string;
  page?: number | string;
  limit?: number | string;
}) {
  const { page, limit, skip } = getPagination(filters.page, filters.limit);
  const now = new Date();
  const startOfToday = new Date(now.toDateString());
  const endOfToday = new Date(startOfToday);
  endOfToday.setHours(23, 59, 59, 999);

  const where: Prisma.FollowUpWhereInput = {};
  if (filters.bucket === 'today') {
    where.followUpDate = { gte: startOfToday, lte: endOfToday };
  } else if (filters.bucket === 'overdue') {
    where.followUpDate = { lt: startOfToday };
  } else if (filters.bucket === 'upcoming') {
    where.followUpDate = { gt: endOfToday };
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { note: { contains: q, mode: 'insensitive' } },
      { customer: { name: { contains: q, mode: 'insensitive' } } },
      { customer: { businessName: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.followUp.count({ where }),
    prisma.followUp.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, businessName: true, status: true } },
        createdBy: { select: { id: true, name: true } },
      },
      skip,
      take: limit,
      orderBy: { followUpDate: 'asc' },
    }),
  ]);

  return { items, meta: paginationMeta(total, page, limit) };
}

export async function createFollowUp(
  customerId: string,
  createdById: string,
  data: { note: string; followUpDate: string },
  actor: Actor
) {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new NotFoundError('Customer not found');

  const followUpDate = new Date(data.followUpDate);

  const [followUp] = await prisma.$transaction([
    prisma.followUp.create({
      data: {
        customerId,
        note: data.note,
        followUpDate,
        createdById,
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.customer.update({
      where: { id: customerId },
      data: { followUpDate, updatedById: actor.id },
    }),
  ]);

  await writeAuditLog({
    userId: actor.id,
    role: actor.role,
    action: 'CREATE_FOLLOWUP',
    module: 'CUSTOMERS',
    entityType: 'FollowUp',
    entityId: followUp.id,
    description: `${actor.name} added follow-up for ${customer.businessName}`,
    metadata: { customerId, note: data.note },
  });

  return followUp;
}
