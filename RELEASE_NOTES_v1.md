# Release Notes — Invento v1.0

**Release date:** June 29, 2025  
**Version:** 1.0.0  
**Status:** Production-ready commercial release

---

## Overview

Invento v1.0 is a complete inventory management platform for restaurants, hotels, retail, warehouses, and more.

This release focuses on **quality, polish, and production readiness** without adding new functional modules.

---

## What's Included

### Inventory Management

| Module | Capabilities |
|--------|-------------|
| **Products** | SKU, barcode, categories, suppliers, multi-location stock, min levels, bulk import |
| **Purchase Orders** | Draft → send → partial/full receive, PDF export, cancel |
| **Goods Receipts** | Manual, Excel, AI invoice; PO linking; stock update on complete |
| **Goods Issues** | Department-based consumption, cost tracking |
| **Stock Transfers** | Inter-location send/receive workflow |
| **Stock Counts** | Physical inventory with barcode scanning, variance, PDF |
| **Adjustments** | Reason-coded corrections with audit trail |
| **Low Stock** | Threshold alerts, one-click reorder |
| **Inventory Ledger** | Full movement history |
| **Audit Log** | Action history by user, module, and entity |

### Dashboard (v1.0)

- Six focused KPIs: inventory value, products, low stock, received/issued/transfers today
- **Today's Tasks** widget:
  - Low stock products
  - Pending purchase orders
  - Open inventory counts
  - Pending goods receipts
- Lazy-loaded 30-day movement chart with empty state
- Recent audit activity and latest receipts
- Low stock list with quick order action

### Onboarding and Demo

- Welcome screen for new organizations
- **Load Demo Data** — ~300 products, POs, receipts, issues, transfers, adjustments, counts, ~1000 audit logs
- **Start Empty** — clean database
- Demo data removable from Settings (Owner only) via `isDemo` flags

### Barcode Stock Count

- USB/Bluetooth scanner (keyboard wedge) and camera scanning
- Scan +1 increment with product lookup
- Filters by category, supplier, count status
- Live count statistics and keyboard shortcuts

---

## Production Readiness (v1.0 Polish)

### UX

- Confirmation dialogs on all destructive actions (complete, delete, send, receive, cancel)
- Success toasts on every completed mutation
- Informative empty states on list pages
- Loading skeletons and pending states on long operations
- Consistent spacing, typography, and shadcn/ui components

### Performance

- Dashboard movement chart lazy-loaded (dynamic import, no SSR)
- Cached dashboard queries (`getCachedDashboardKpis`, `getCachedTodaysTasks`, etc.)
- Paginated tables on large datasets

### Quality

- TypeScript strict mode — zero errors
- ESLint — zero warnings
- No leftover TODO, FIXME, or console.log in application code
- Full English and Croatian translations

### Documentation

- `README.md` — project overview and quick start
- `INSTALLATION.md` — setup and deployment
- `FEATURES.md` — feature reference
- `CHANGELOG.md` — version history
- `LICENSE.md` — commercial license
- `RELEASE_NOTES_v1.md` — this document

---

## Tech Stack

- Next.js 15 (App Router), React 19, TypeScript
- PostgreSQL + Prisma ORM
- Clerk authentication
- Tailwind CSS v4, shadcn/ui, Recharts, Sonner

---

## Upgrade from Pre-release

1. Back up your database
2. Pull v1.0.0
3. Run migrations: `DATABASE_URL="$DIRECT_URL" npx prisma migrate deploy`
4. Rebuild: `npm run build`
5. New organizations will see the welcome onboarding; existing orgs are unaffected

---

## Known Limitations

- AI invoice parsing requires `OPENAI_API_KEY`
- Single-organization license per purchase (see LICENSE.md for multi-site)
- Camera barcode scanning requires HTTPS in production

---

## Getting Started

```bash
npm install
cp .env.example .env
# Configure DATABASE_URL, DIRECT_URL, Clerk keys
DATABASE_URL="$DIRECT_URL" npx prisma migrate deploy
npm run dev
```

Register, complete onboarding, and explore with demo data — or start fresh and build your catalog.

**Thank you for choosing Invento.**
