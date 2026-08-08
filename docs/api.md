# API Documentation

Base URL (local): `http://localhost:5000/api`

All success responses:

```json
{ "success": true, "data": {}, "message": "..." }
```

Error responses:

```json
{ "success": false, "message": "...", "errors": [], "details": {} }
```

Protected routes require:

```http
Authorization: Bearer <JWT>
```

## Auth

### POST /auth/login
Body: `{ "email": "", "password": "" }`

### GET /auth/me
Auth required

### GET /users
Admin only

## Customers

- `GET /customers?search=&status=&customerType=&page=&limit=`
- `GET /customers/:id`
- `POST /customers`
- `PUT /customers/:id`
- `GET /customers/:customerId/follow-ups`
- `POST /customers/:customerId/follow-ups`

## Products

- `GET /products?search=&category=&warehouseId=&lowStock=&page=&limit=`
- `GET /products/:id`
- `POST /products` (ADMIN, WAREHOUSE)
- `PUT /products/:id` (ADMIN, WAREHOUSE)
- `GET /products/meta/warehouses`
- `GET /products/meta/categories`

## Stock

- `GET /stock/movements?productId=&movementType=&from=&to=&page=&limit=`
- `POST /stock/in` (ADMIN, WAREHOUSE) controlled intake only

## Challans

- `GET /challans?search=&status=&customerId=&from=&to=&page=&limit=`
- `GET /challans/:id`
- `POST /challans` → creates DRAFT
- `POST /challans/:id/confirm` → atomic stock update
- `POST /challans/:id/cancel` → DRAFT only

Insufficient stock example (`409`):

```json
{
  "success": false,
  "message": "Insufficient stock",
  "details": {
    "productId": "...",
    "productName": "Dell Laptop",
    "available": 5,
    "requested": 10
  }
}
```

## Dashboard / Health

- `GET /dashboard`
- `GET /health`
