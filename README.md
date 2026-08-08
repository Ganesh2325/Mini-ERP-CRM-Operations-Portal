# Mini ERP + CRM Operations Portal

Internal wholesale/distribution operations portal for customers, products, inventory, stock movements, CRM follow-ups, and sales challans.

## Business Context

Built for internal employees (Sales, Warehouse, Accounts, Administration) at a wholesale/distribution company. The critical workflow is:

```text
Employee Login → Customer → Product → Sales Challan (Draft) → Confirm → Stock Validation → Atomic Stock Update → Stock Movement → Confirmed Challan
```

## Features

- JWT authentication with role-based access (`ADMIN`, `SALES`, `WAREHOUSE`, `ACCOUNTS`)
- Customer CRM with search, filters, pagination, detail page, and follow-ups
- Product inventory with warehouses, low-stock / out-of-stock indicators
- Controlled stock movement audit log
- Sales challans with product snapshots, draft/confirm/cancel
- Atomic challan confirmation (no partial stock updates, no negative stock)
- Operational dashboard
- Responsive admin UI

## Tech Stack

| Layer | Technology |
|------|------------|
| Frontend | React, TypeScript, Vite, React Router, Axios, Tailwind CSS, React Hook Form, Zod |
| Backend | Node.js, TypeScript, Express.js, Zod, JWT, bcrypt, Helmet |
| Database | PostgreSQL + Prisma ORM |
| Local DB | Docker Compose |

## Architecture

```text
Frontend (React)
   ↓ Axios REST
Backend Routes → Controllers → Services → Prisma → PostgreSQL
```

See [docs/architecture.md](docs/architecture.md).

## Project Structure

```text
mini-erp-crm/
├── frontend/
├── backend/
│   └── prisma/
├── docs/
├── postman/
├── docker-compose.yml
└── README.md
```

## Database Design

Entities: `users`, `customers`, `follow_ups`, `warehouses`, `products`, `stock_movements`, `challans`, `challan_items`, `challan_sequences`.

See [docs/database.md](docs/database.md) for the ER overview and constraints.

## Authentication & RBAC

- `POST /api/auth/login` returns JWT + user + **permissions**
- JWT contains `id`, `email`, `role`, `name`
- Backend enforces **permission middleware** (`requirePermission`) on every protected route
- Frontend uses role-specific navigation + `<Can permission="...">` action gating

| Role | Workspace |
|------|-----------|
| ADMIN | Executive Command Center — users, roles matrix, audit logs, all modules |
| SALES | Sales Challans workspace — customers, follow-ups, challan create/confirm |
| WAREHOUSE | Inventory Command Center — products, stock IN, movements, low-stock |
| ACCOUNTS | Customer CRM workspace — customers, follow-ups, intelligence, challan view |

| Role | Access |
|------|--------|
| ADMIN | Full access including users, roles, audit |
| SALES | Customers, follow-ups, product/stock view, challans (create/confirm) |
| WAREHOUSE | Products, inventory, stock IN, stock movements, confirmed challan view |
| ACCOUNTS | Customer CRM write, follow-ups, product/challan read |

## API Documentation

- Summary: [docs/api.md](docs/api.md)
- Postman: [postman/mini-erp-api.json](postman/mini-erp-api.json)
- Business rules: [docs/business-rules.md](docs/business-rules.md)

## Environment Variables

### Backend (`backend/.env`)

```env
PORT=5000
DATABASE_URL=postgresql://erp:erp_secret@localhost:5432/mini_erp_crm?schema=public
JWT_SECRET=dev-jwt-secret-change-in-production-min-32-chars
JWT_EXPIRES_IN=8h
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

Copy from `.env.example` files. Never commit real secrets.

## Local Development

### Prerequisites

- Node.js 20+
- Docker Desktop (for PostgreSQL)

### 1. Start database

```bash
docker compose up -d postgres
```

### 2. Backend

```bash
cd backend
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

API: `http://localhost:5000`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

UI: `http://localhost:5173`

### Health check

```bash
curl http://localhost:5000/api/health
```

## Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | Admin@123 |
| Sales | sales@example.com | Sales@123 |
| Warehouse | warehouse@example.com | Warehouse@123 |
| Accounts | accounts@example.com | Accounts@123 |

## Testing

```bash
cd backend
npm test
```

Critical coverage includes:

- Valid/invalid login and RBAC
- Customer CRUD / search / validation
- Draft challan does **not** reduce stock
- Confirm reduces stock and creates OUT movement
- Insufficient stock returns `409`
- Multi-product atomic rollback
- Product snapshot immutability

## Deployment

Deployment is intentionally deferred until requested. Recommended free stack:

- Frontend → Vercel
- Backend → Render
- Database → Neon PostgreSQL

Documented deployment steps will be finalized when you ask to deploy.

## Business Rules

1. Draft challans never change stock.
2. Confirmed challans validate **all** items, then reduce stock and write OUT movements in one transaction.
3. Stock can never go negative.
4. Challan items store product snapshots (`productName`, `sku`, `unitPrice`).
5. Arbitrary stock edits from the UI are not allowed; warehouse may only use controlled stock-in.
6. Confirmed challan cancellation/reversal is outside MVP.

## Assumptions

1. Challan numbers are generated as `CH-00001` via a DB sequence table (`challan_sequences`).
2. One product belongs to one warehouse (no transfers).
3. Accounts is read-oriented; no full accounting/invoice module.
4. Purchase Orders and Invoices are out of MVP scope.
5. Duplicate products on a single challan are rejected.
6. Product SKU is uppercased on create/update.

## Known Limitations

- No confirmed-challan stock reversal
- No purchase orders / invoices / PDF export
- No multi-warehouse transfers
- No image uploads
- AWS deployment not implemented (optional bonus)

## Future Improvements

- Confirmed challan reversal with compensating IN movements
- PDF invoice export
- Dockerized full stack
- GitHub Actions CI
- AWS deployment

## Server Setup Notes

- Local PostgreSQL runs via Docker Compose (`postgres:16-alpine`)
- Prisma manages schema/migrations/seed
- JWT secret and DB URL come from environment variables
- CORS is restricted to `FRONTEND_URL`
- Helmet is enabled on the API

---

**Status:** Local build complete. GitHub push and cloud deployment await your go-ahead.
