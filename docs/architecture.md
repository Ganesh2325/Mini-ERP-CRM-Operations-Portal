# Architecture

## Overview

The Mini ERP + CRM Operations Portal is a modular monolith:

- React SPA for internal employees
- Express REST API for business logic
- PostgreSQL for durable state
- Prisma for typed data access and transactions

## Layers

### Backend

```text
HTTP Request
  → Routes (auth + RBAC + validation)
  → Controllers (thin request/response)
  → Services (business rules)
  → Prisma Client
  → PostgreSQL
```

Critical inventory logic lives in `challan.service.ts` inside a Prisma interactive transaction with `Serializable` isolation.

### Frontend

```text
Pages
  → Components
  → Service clients (Axios)
  → REST API
```

Auth state is stored in React context + `localStorage` (`token`, `user`). Sidebar navigation is filtered by role; backend still enforces authorization.

## Security

- Passwords hashed with bcrypt
- JWT bearer auth
- Role middleware on routes
- Zod validation on write endpoints
- Helmet + CORS (`FRONTEND_URL`)
- No password hashes in API responses
- No stack traces in production responses

## Key Modules

1. Authentication / Users
2. Customers + Follow-ups
3. Products + Warehouses
4. Stock Movements
5. Sales Challans
6. Dashboard + Health

## Challan Confirmation Flow

```text
POST /api/challans/:id/confirm
  1. Load DRAFT challan + items
  2. Begin transaction
  3. Load current product stock
  4. Validate ALL quantities
  5. If any insufficient → throw InsufficientStockError (rollback)
  6. Decrement stock for ALL items
  7. Create OUT stock movements
  8. Mark challan CONFIRMED
  9. Commit
```

## Deployment Topology (recommended)

```text
Browser → Vercel (frontend)
       → Render (backend API)
       → Neon (PostgreSQL)
```

Local development uses Docker Compose for PostgreSQL only.
