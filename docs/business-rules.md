# Business Rules

## Authentication

- Login requires valid email/password
- Passwords are bcrypt-hashed
- JWT authorizes subsequent requests
- Frontend role checks are UX only; backend is authoritative

## Customers / CRM

- Customer type: Retail, Wholesale, Distributor
- Status: Lead, Active, Inactive
- GST optional
- Follow-up notes append history and update customer follow-up date

## Inventory

- Low stock when `currentStock <= minimumStock`
- Out of stock when `currentStock = 0`
- Stock cannot be arbitrarily overwritten from product edit UI
- Warehouse/Admin may perform controlled stock IN via `/api/stock/in`

## Sales Challan

### Creation
- Requires existing customer
- Requires at least one product line
- Quantity must be > 0
- Creates status `DRAFT`
- Stores product snapshot values
- Does **not** change stock

### Confirmation
- Only DRAFT can be confirmed
- Validate stock for every item first
- If any item is insufficient:
  - HTTP 409
  - no stock changes
  - no movements
  - challan remains DRAFT
- On success:
  - reduce stock for all items
  - create OUT movements with reason `Sales Challan CH-XXXXX`
  - mark CONFIRMED
  - all in one DB transaction

### Cancellation
- Only DRAFT can be cancelled
- Confirmed reversal is outside MVP

## Product Snapshot

If product master data changes after challan creation, existing challan items continue showing original name/SKU/price.
