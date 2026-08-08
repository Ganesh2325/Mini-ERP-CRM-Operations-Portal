# Database Design

## ER Overview

```text
User ─────────────┬──────── Challans
                  ├──────── StockMovements
                  └──────── FollowUps

Customer ─────────┬──────── Challans
                  └──────── FollowUps

Warehouse ──────── Product ─┬── StockMovements
                            └── ChallanItems

Challan ────────── ChallanItems
ChallanSequence ── (counter for CH-XXXXX)
```

## Tables

### users
- `email` UNIQUE
- `role`: ADMIN | SALES | WAREHOUSE | ACCOUNTS
- password stored as bcrypt hash only

### customers
Indexes on `name`, `mobile`, `businessName`, `status`, `customerType`

### follow_ups
Belongs to customer + creator user

### warehouses
Simple location master for MVP

### products
- `sku` UNIQUE
- `unitPrice >= 0` (app-validated)
- `currentStock >= 0` (app + transaction enforced)
- `minimumStock >= 0`
- belongs to one warehouse

### stock_movements
- `movementType`: IN | OUT
- audit fields: reason, createdBy, createdAt

### challans
- `challanNumber` UNIQUE (`CH-00001` style)
- `status`: DRAFT | CONFIRMED | CANCELLED

### challan_items
Snapshot fields required by business rule:
- `productId`
- `productName`
- `sku`
- `unitPrice`
- `quantity`

### challan_sequences
Single-row counter used to generate challan numbers atomically.

## Integrity Rules

1. Foreign keys for all relations
2. Unique constraints on email, sku, challanNumber
3. Stock never negative after confirmation
4. Draft confirmation failures leave stock and movements unchanged
5. Historical challan item snapshots are immutable
