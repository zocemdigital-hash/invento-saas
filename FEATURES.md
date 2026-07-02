# Features

Invento v1.0 — complete feature reference.

## Dashboard

- **KPI cards:** inventory value, total products, low stock count, goods received/issued/transfers today
- **Today's Tasks:** low stock products, pending purchase orders, open inventory counts, pending goods receipts
- **Movement chart:** received vs issued over 30 days (lazy-loaded)
- **Recent activity:** latest audit log entries
- **Quick links:** latest receipts, low stock products with one-click reorder

## Products

- Full product catalog with SKU, barcode, categories, suppliers
- Multi-location stock levels and minimum stock thresholds
- Purchase and sale pricing with VAT
- Bulk import from Excel
- Barcode generation and printing
- Product search across the dashboard

## Purchase Orders

- Create, edit, and send orders to suppliers
- Partial and full receiving into goods receipts
- Status timeline (draft → sent → partial → received)
- PDF export
- Cancel and delete with confirmation

## Goods Receipts

- Manual entry, Excel import, and AI invoice parsing
- Link to purchase orders for partial receiving
- Complete receipt to update stock and inventory ledger
- Invoice details (number, date, VAT, discounts)

## Goods Issues

- Issue stock to departments (kitchen, bar, housekeeping, etc.)
- Track employee and issue date
- Stock validation before completion
- Cost tracking per line item

## Stock Transfers

- Move stock between storage locations
- Send → receive workflow with confirmation at each step
- Cancel in draft or sent status

## Stock Counts (Inventory Count)

- Location-based physical counts
- Expected vs counted quantities with variance
- Barcode scanner support (keyboard wedge and camera)
- Product filters and count statistics
- Employee signature on completion
- PDF export

## Stock Adjustments

- Correct stock for damage, expiry, theft, etc.
- Reason codes with audit trail
- Draft → complete workflow

## Low Stock Alerts

- Products below minimum threshold
- One-click purchase order creation from alert

## Inventory Ledger

- Full transaction history (IN, OUT, ADJUSTMENT, TRANSFER)
- Filter by product, location, date, reference type

## Audit Log

- Immutable log of all significant actions
- Filter by module, action, user, date
- ~1000 demo audit entries when demo data is loaded

## Settings

- Organization profile
- **Business Profile** — Restaurant, Hotel, Café, Bar, Warehouse, Retail (adapts department labels and demo data)
- User roles (Owner, Admin, Manager, Staff)
- Demo data: load, clear, or reset (Owner only)
- Theme: light / dark / system

## Onboarding

- Welcome screen for new organizations
- Choose demo data or empty database
- Redirects to dashboard when complete

## Demo Data

- ~300 realistic hospitality products
- Sample purchase orders, receipts, issues, transfers, adjustments, counts
- Safely removable without affecting non-demo records (`isDemo` flag)
- Reloadable from Settings

## Internationalization

- English and Croatian (full UI coverage)
- Locale-aware dates and currency (EUR)

## Security and Multi-Tenancy

- Clerk authentication
- Organization-scoped data isolation
- Role-based access (Owner required for demo data and sensitive settings)
- Confirmation dialogs for all destructive actions
- Toast feedback for all successful mutations

## UX Standards (v1.0)

- Consistent spacing, typography, and button styles (shadcn/ui)
- Empty states on all list views
- Loading skeletons on data-heavy pages
- Confirmation before complete, delete, send, receive, cancel
- Success and error toasts via Sonner
- Paginated tables for large datasets
