/**
 * One-off live API audit for production-readiness checks.
 * Run: npx tsx scripts/live-audit.ts
 */
import { PrismaClient } from '@prisma/client';

const BASE = process.env.API_URL || 'http://localhost:5000/api';
const prisma = new PrismaClient();

type Check = { ok: boolean; msg: string };
const checks: Check[] = [];

function assert(cond: unknown, msg: string) {
  checks.push({ ok: Boolean(cond), msg });
  console.log(`${cond ? 'PASS' : 'FAIL'}: ${msg}`);
}

async function req(
  method: string,
  path: string,
  token?: string,
  body?: unknown
): Promise<{ status: number; json: any }> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

async function login(email: string, password: string) {
  const { status, json } = await req('POST', '/auth/login', undefined, { email, password });
  if (status !== 200) throw new Error(`Login failed for ${email}: ${status}`);
  return json.data.token as string;
}

async function main() {
  console.log('Reseeding clean DB...');
  const { execSync } = await import('node:child_process');
  execSync('npx prisma db seed', { stdio: 'inherit', cwd: process.cwd() });

  // 401
  {
    const r = await req('GET', '/customers');
    assert(r.status === 401, 'GET /customers without auth → 401');
  }

  const admin = await login('admin@example.com', 'Admin@123');
  const sales = await login('sales@example.com', 'Sales@123');
  const warehouse = await login('warehouse@example.com', 'Warehouse@123');
  const accounts = await login('accounts@example.com', 'Accounts@123');
  assert(admin && sales && warehouse && accounts, 'All 4 role logins succeed');

  const dashAdmin = await req('GET', '/dashboard', admin);
  assert(dashAdmin.json.data.metrics.totalCustomers === 0, 'Admin dashboard totalCustomers=0');
  assert(dashAdmin.json.data.metrics.totalProducts === 0, 'Admin dashboard totalProducts=0');
  assert(dashAdmin.json.data.metrics.confirmedChallans === 0, 'Admin dashboard confirmedChallans=0');

  for (const [tok, label] of [
    [sales, 'Sales'],
    [warehouse, 'Warehouse'],
    [accounts, 'Accounts'],
  ] as const) {
    const d = await req('GET', '/dashboard', tok);
    assert(d.status === 200 && d.json.data?.metrics, `${label} role dashboard OK`);
  }

  const emptyCustomers = await req('GET', '/customers', sales);
  assert(emptyCustomers.json.data.items.length === 0 && emptyCustomers.json.data.meta.total === 0, 'GET /customers empty');
  const emptyProducts = await req('GET', '/products', sales);
  assert(emptyProducts.json.data.items.length === 0, 'GET /products empty');
  const emptyChallans = await req('GET', '/challans', sales);
  assert(emptyChallans.json.data.items.length === 0, 'GET /challans empty');
  const emptyFu = await req('GET', '/customers/follow-ups/all', sales);
  assert(emptyFu.json.data.items.length === 0, 'GET follow-ups empty');
  const emptySm = await req('GET', '/stock/movements', warehouse);
  assert(emptySm.json.data.items.length === 0, 'GET stock movements empty');

  // RBAC
  assert((await req('POST', '/products', sales, { name: 'X', sku: 'X', category: 'T', unitPrice: 1, currentStock: 1, minimumStock: 0, warehouseId: 'x' })).status === 403, 'SALES POST /products → 403');
  assert((await req('POST', '/challans', accounts, { customerId: 'x', items: [] })).status === 403, 'ACCOUNTS POST /challans → 403');
  assert((await req('POST', '/customers', warehouse, { name: 'X', mobile: '9000000000', businessName: 'X', customerType: 'RETAIL', address: 'X' })).status === 403, 'WAREHOUSE POST /customers → 403');
  assert((await req('POST', '/stock/in', sales, { productId: 'x', quantity: 1, reason: 'x' })).status === 403, 'SALES POST /stock/in → 403');
  assert((await req('GET', '/users', sales)).status === 403, 'SALES GET /users → 403');
  assert((await req('POST', '/challans/fake/confirm', accounts)).status === 403, 'ACCOUNTS confirm → 403');

  // CRM
  const cust = await req('POST', '/customers', sales, {
    name: 'Real Customer',
    mobile: '9876500001',
    email: 'real@test.com',
    businessName: 'Real Biz',
    gstNumber: '27AAAAA0000A1Z5',
    customerType: 'WHOLESALE',
    address: '12 Test St',
    status: 'LEAD',
    followUpDate: '2026-08-20',
    notes: 'Initial note',
  });
  assert(cust.status === 201 && cust.json.data.id, 'Create customer');
  const cid = cust.json.data.id;

  const custGet = await req('GET', `/customers/${cid}`, sales);
  assert(custGet.json.data.email === 'real@test.com' && custGet.json.data.gstNumber === '27AAAAA0000A1Z5', 'Customer fields persisted');

  const custUp = await req('PUT', `/customers/${cid}`, sales, { status: 'ACTIVE', notes: 'Updated' });
  assert(custUp.json.data.status === 'ACTIVE', 'Update customer');

  const search = await req('GET', '/customers?search=Real%20Biz', sales);
  assert(search.json.data.items.length >= 1, 'Search customer');

  const fup = await req('POST', `/customers/${cid}/follow-ups`, sales, {
    note: 'Called customer',
    followUpDate: '2026-08-25',
  });
  assert(fup.status === 201 || fup.status === 200, 'Add follow-up');

  // Product + stock
  const whList = await req('GET', '/products/meta/warehouses', warehouse);
  const wid = whList.json.data[0].id;
  const sku = `DL${Date.now()}`;
  const prod = await req('POST', '/products', warehouse, {
    name: 'Dell Laptop',
    sku,
    category: 'Laptops',
    unitPrice: 65000,
    currentStock: 0,
    minimumStock: 5,
    warehouseId: wid,
  });
  assert(prod.status === 201, 'Create product');
  const pid = prod.json.data.id;

  const stockIn = await req('POST', '/stock/in', warehouse, { productId: pid, quantity: 5, reason: 'New Purchase' });
  assert(stockIn.status === 200 || stockIn.status === 201, 'Stock IN');
  const afterIn = await req('GET', `/products/${pid}`, warehouse);
  assert(afterIn.json.data.currentStock === 5, 'Stock=5 after IN');

  // Negative stock
  const draftBad = await req('POST', '/challans', sales, {
    customerId: cid,
    items: [{ productId: pid, quantity: 10 }],
  });
  const confirmBad = await req('POST', `/challans/${draftBad.json.data.id}/confirm`, sales);
  assert(confirmBad.status === 409 && confirmBad.json.message === 'Insufficient stock', 'Oversell → 409 Insufficient stock');
  const still = await req('GET', `/products/${pid}`, warehouse);
  assert(still.json.data.currentStock === 5, 'Stock stays 5 after failed confirm');

  // Confirm + snapshot
  const draftOk = await req('POST', '/challans', sales, {
    customerId: cid,
    items: [{ productId: pid, quantity: 2 }],
  });
  assert(draftOk.json.data.status === 'DRAFT', 'Draft challan');
  assert(Number(draftOk.json.data.items[0].unitPrice) === 65000, 'Snapshot price 65000');

  await req('PUT', `/products/${pid}`, warehouse, { unitPrice: 70000, name: 'Dell Laptop Pro' });

  const confirm = await req('POST', `/challans/${draftOk.json.data.id}/confirm`, sales);
  assert(confirm.json.data.status === 'CONFIRMED', 'Confirm challan');

  const detail = await req('GET', `/challans/${draftOk.json.data.id}`, sales);
  assert(detail.json.data.items[0].productName === 'Dell Laptop', 'Snapshot name unchanged');
  assert(Number(detail.json.data.items[0].unitPrice) === 65000, 'Snapshot price unchanged');

  const finalProd = await req('GET', `/products/${pid}`, warehouse);
  assert(finalProd.json.data.currentStock === 3, 'Stock 5→3');

  const moves = await req('GET', `/stock/movements?productId=${pid}`, warehouse);
  const out = (moves.json.data.items as any[]).some((m) => m.movementType === 'OUT' && m.quantity === 2);
  assert(out, 'OUT movement created');

  const accCh = await req('GET', '/challans?status=CONFIRMED', accounts);
  assert(accCh.json.data.items.length >= 1, 'Accounts sees confirmed challan');
  const whCh = await req('GET', '/challans?status=CONFIRMED', warehouse);
  assert(whCh.json.data.items.length >= 1, 'Warehouse sees confirmed challan');

  const audit = await req('GET', '/audit-logs?limit=50', admin);
  assert(audit.json.data.items.length > 0, 'Admin audit logs present');
  const actions = (audit.json.data.items as any[]).map((a) => a.action).join(',');
  assert(/LOGIN/.test(actions), 'Audit has LOGIN');
  assert(/CUSTOMER|CREATE/.test(actions), 'Audit has customer create');
  assert(/CONFIRM|CHALLAN/.test(actions), 'Audit has challan confirm');

  const me = await req('GET', '/auth/me', admin);
  assert(me.json.data.password === undefined, 'auth/me no password');
  const users = await req('GET', '/users', admin);
  const first = Array.isArray(users.json.data) ? users.json.data[0] : users.json.data.items?.[0];
  assert(first && first.password === undefined, 'users list no password');

  assert((await req('POST', '/customers', sales, { name: '' })).status === 422, 'Invalid customer → 422');

  const failed = checks.filter((c) => !c.ok).length;
  const passed = checks.filter((c) => c.ok).length;
  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
