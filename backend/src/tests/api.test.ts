import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../config/prisma';

const app = createApp();

async function login(email: string, password: string) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res;
}

describe('Authentication', () => {
  it('logs in with valid credentials', async () => {
    const res = await login('sales@example.com', 'Sales@123');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('SALES');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects invalid password', async () => {
    const res = await login('sales@example.com', 'WrongPassword');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(422);
  });

  it('rejects invalid token', async () => {
    const res = await request(app)
      .get('/api/customers')
      .set('Authorization', 'Bearer invalid.token');
    expect(res.status).toBe(401);
  });
});

describe('RBAC', () => {
  let adminToken = '';
  let salesToken = '';
  let warehouseToken = '';
  let accountsToken = '';

  beforeAll(async () => {
    adminToken = (await login('admin@example.com', 'Admin@123')).body.data.token;
    salesToken = (await login('sales@example.com', 'Sales@123')).body.data.token;
    warehouseToken = (await login('warehouse@example.com', 'Warehouse@123')).body.data.token;
    accountsToken = (await login('accounts@example.com', 'Accounts@123')).body.data.token;
  });

  it('allows admin to list users', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('forbids sales from listing users', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${salesToken}`);
    expect(res.status).toBe(403);
  });

  it('allows accounts to create customers but forbids challan create', async () => {
    const createCustomer = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${accountsToken}`)
      .send({
        name: 'Accounts Customer',
        mobile: '9111000000',
        businessName: 'Accounts Biz',
        customerType: 'RETAIL',
        address: 'Accounts Address',
        status: 'LEAD',
      });
    expect(createCustomer.status).toBe(201);

    const createChallan = await request(app)
      .post('/api/challans')
      .set('Authorization', `Bearer ${accountsToken}`)
      .send({ customerId: createCustomer.body.data.id, items: [] });
    expect(createChallan.status).toBe(403);
  });

  it('forbids warehouse from creating customers', async () => {
    const res = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .send({
        name: 'X',
        mobile: '9000000000',
        businessName: 'X',
        customerType: 'RETAIL',
        address: 'X',
      });
    expect(res.status).toBe(403);
  });

  it('forbids accounts from creating products', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${accountsToken}`)
      .send({
        name: 'X',
        sku: 'X1',
        category: 'Test',
        unitPrice: 10,
        minimumStock: 0,
        warehouseId: 'x',
      });
    expect(res.status).toBe(403);
  });

  it('allows warehouse to create products with zero opening stock', async () => {
    const warehouses = await request(app)
      .get('/api/products/meta/warehouses')
      .set('Authorization', `Bearer ${warehouseToken}`);
    const warehouseId = warehouses.body.data[0].id;

    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${warehouseToken}`)
      .send({
        name: 'Test Cable',
        sku: `TEST-CABLE-${Date.now()}`,
        category: 'Accessories',
        unitPrice: 199,
        minimumStock: 2,
        warehouseId,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.currentStock).toBe(0);
  });
});

describe('Customers', () => {
  let salesToken = '';

  beforeAll(async () => {
    salesToken = (await login('sales@example.com', 'Sales@123')).body.data.token;
  });

  it('creates, reads, updates and searches customers', async () => {
    const create = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        name: 'Test Customer',
        mobile: '9000011111',
        businessName: 'Test Biz',
        customerType: 'RETAIL',
        address: 'Test Address',
        status: 'LEAD',
      });
    expect(create.status).toBe(201);
    const id = create.body.data.id;

    const get = await request(app)
      .get(`/api/customers/${id}`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(get.status).toBe(200);
    expect(get.body.data.name).toBe('Test Customer');

    const update = await request(app)
      .put(`/api/customers/${id}`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ status: 'ACTIVE' });
    expect(update.status).toBe(200);
    expect(update.body.data.status).toBe('ACTIVE');

    const search = await request(app)
      .get('/api/customers')
      .query({ search: 'Test Biz' })
      .set('Authorization', `Bearer ${salesToken}`);
    expect(search.status).toBe(200);
    expect(search.body.data.items.length).toBeGreaterThan(0);
  });

  it('returns 404 for missing customer', async () => {
    const res = await request(app)
      .get('/api/customers/does-not-exist')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(res.status).toBe(404);
  });

  it('validates customer payload', async () => {
    const res = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ name: '' });
    expect(res.status).toBe(422);
  });
});

describe('Challan stock transactions', () => {
  let salesToken = '';
  let warehouseId = '';

  beforeAll(async () => {
    salesToken = (await login('sales@example.com', 'Sales@123')).body.data.token;
    const warehouses = await request(app)
      .get('/api/products/meta/warehouses')
      .set('Authorization', `Bearer ${salesToken}`);
    warehouseId = warehouses.body.data[0].id;
  });

  it('draft does not reduce stock; confirm reduces and creates OUT movement', async () => {
    const product = await prisma.product.create({
      data: {
        name: 'Dell Laptop Test',
        sku: `DELL-TEST-${Date.now()}`,
        category: 'Laptops',
        unitPrice: 65000,
        currentStock: 50,
        minimumStock: 10,
        warehouseId,
      },
    });

    const customer = await prisma.customer.create({
      data: {
        name: 'Challan Customer',
        mobile: '9000022222',
        businessName: 'Challan Biz',
        customerType: 'RETAIL',
        address: 'Test Address',
        status: 'ACTIVE',
      },
    });

    const draft = await request(app)
      .post('/api/challans')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        customerId: customer.id,
        items: [{ productId: product.id, quantity: 10 }],
      });
    expect(draft.status).toBe(201);
    expect(draft.body.data.status).toBe('DRAFT');

    const afterDraft = await prisma.product.findUnique({ where: { id: product.id } });
    expect(afterDraft?.currentStock).toBe(50);

    const confirm = await request(app)
      .post(`/api/challans/${draft.body.data.id}/confirm`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(confirm.status).toBe(200);
    expect(confirm.body.data.status).toBe('CONFIRMED');

    const afterConfirm = await prisma.product.findUnique({ where: { id: product.id } });
    expect(afterConfirm?.currentStock).toBe(40);

    const movement = await prisma.stockMovement.findFirst({
      where: {
        productId: product.id,
        movementType: 'OUT',
        quantity: 10,
        reason: `Sales Challan ${draft.body.data.challanNumber}`,
      },
    });
    expect(movement).toBeTruthy();
  });

  it('rejects insufficient stock with 409 and leaves draft unchanged', async () => {
    const product = await prisma.product.create({
      data: {
        name: 'Low Stock Item',
        sku: `LOW-${Date.now()}`,
        category: 'Test',
        unitPrice: 100,
        currentStock: 5,
        minimumStock: 1,
        warehouseId,
      },
    });
    const customer = await prisma.customer.create({
      data: {
        name: 'Low Stock Customer',
        mobile: '9000033333',
        businessName: 'Low Stock Biz',
        customerType: 'RETAIL',
        address: 'Test Address',
        status: 'ACTIVE',
      },
    });

    const draft = await request(app)
      .post('/api/challans')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        customerId: customer.id,
        items: [{ productId: product.id, quantity: 10 }],
      });

    const confirm = await request(app)
      .post(`/api/challans/${draft.body.data.id}/confirm`)
      .set('Authorization', `Bearer ${salesToken}`);

    expect(confirm.status).toBe(409);
    expect(confirm.body.message).toBe('Insufficient stock');
    expect(confirm.body.details.available).toBe(5);
    expect(confirm.body.details.requested).toBe(10);

    const after = await prisma.product.findUnique({ where: { id: product.id } });
    expect(after?.currentStock).toBe(5);

    const challan = await prisma.challan.findUnique({ where: { id: draft.body.data.id } });
    expect(challan?.status).toBe('DRAFT');

    const movements = await prisma.stockMovement.count({
      where: { productId: product.id, movementType: 'OUT' },
    });
    expect(movements).toBe(0);
  });

  it('atomically rolls back when one of multiple products is insufficient', async () => {
    const productA = await prisma.product.create({
      data: {
        name: 'Product A',
        sku: `A-${Date.now()}`,
        category: 'Test',
        unitPrice: 10,
        currentStock: 10,
        minimumStock: 0,
        warehouseId,
      },
    });
    const productB = await prisma.product.create({
      data: {
        name: 'Product B',
        sku: `B-${Date.now()}`,
        category: 'Test',
        unitPrice: 10,
        currentStock: 10,
        minimumStock: 0,
        warehouseId,
      },
    });
    const customer = await prisma.customer.create({
      data: {
        name: 'Atomic Customer',
        mobile: '9000044444',
        businessName: 'Atomic Biz',
        customerType: 'RETAIL',
        address: 'Test Address',
        status: 'ACTIVE',
      },
    });

    const draft = await request(app)
      .post('/api/challans')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        customerId: customer.id,
        items: [
          { productId: productA.id, quantity: 5 },
          { productId: productB.id, quantity: 20 },
        ],
      });

    const confirm = await request(app)
      .post(`/api/challans/${draft.body.data.id}/confirm`)
      .set('Authorization', `Bearer ${salesToken}`);

    expect(confirm.status).toBe(409);

    const a = await prisma.product.findUnique({ where: { id: productA.id } });
    const b = await prisma.product.findUnique({ where: { id: productB.id } });
    expect(a?.currentStock).toBe(10);
    expect(b?.currentStock).toBe(10);

    const movements = await prisma.stockMovement.count({
      where: { productId: { in: [productA.id, productB.id] }, movementType: 'OUT' },
    });
    expect(movements).toBe(0);

    const challan = await prisma.challan.findUnique({ where: { id: draft.body.data.id } });
    expect(challan?.status).toBe('DRAFT');
  });

  it('keeps product snapshot after product price/name change', async () => {
    const product = await prisma.product.create({
      data: {
        name: 'Dell Laptop',
        sku: `SNAP-${Date.now()}`,
        category: 'Laptops',
        unitPrice: 65000,
        currentStock: 20,
        minimumStock: 2,
        warehouseId,
      },
    });
    const customer = await prisma.customer.create({
      data: {
        name: 'Snapshot Customer',
        mobile: '9000055555',
        businessName: 'Snapshot Biz',
        customerType: 'RETAIL',
        address: 'Test Address',
        status: 'ACTIVE',
      },
    });

    const draft = await request(app)
      .post('/api/challans')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        customerId: customer.id,
        items: [{ productId: product.id, quantity: 2 }],
      });

    await prisma.product.update({
      where: { id: product.id },
      data: { name: 'Dell Laptop Pro', unitPrice: 70000 },
    });

    const detail = await request(app)
      .get(`/api/challans/${draft.body.data.id}`)
      .set('Authorization', `Bearer ${salesToken}`);

    expect(detail.body.data.items[0].productName).toBe('Dell Laptop');
    expect(Number(detail.body.data.items[0].unitPrice)).toBe(65000);
  });
});

describe('Health', () => {
  it('returns healthy', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('API is healthy');
  });
});
