import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database (test users only — no demo business data)...');

  await prisma.challanItem.deleteMany();
  await prisma.challan.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.followUp.deleteMany();
  await prisma.product.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.challanSequence.deleteMany();

  const passwordHash = async (password: string) => bcrypt.hash(password, 10);

  const [admin, sales, warehouse, accounts] = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        password: await passwordHash('Admin@123'),
        role: Role.ADMIN,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Sales User',
        email: 'sales@example.com',
        password: await passwordHash('Sales@123'),
        role: Role.SALES,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Warehouse User',
        email: 'warehouse@example.com',
        password: await passwordHash('Warehouse@123'),
        role: Role.WAREHOUSE,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Accounts User',
        email: 'accounts@example.com',
        password: await passwordHash('Accounts@123'),
        role: Role.ACCOUNTS,
      },
    }),
  ]);

  await prisma.challanSequence.create({ data: { id: 1, counter: 0 } });

  // Required infrastructure for product FK — not demo inventory/customers.
  await prisma.warehouse.create({
    data: { name: 'Main Warehouse', location: 'Default' },
  });

  console.log('Seed complete.');
  console.log({
    users: [admin.email, sales.email, warehouse.email, accounts.email],
    note: 'No customers, products, challans, follow-ups, stock, or audit demo data.',
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
