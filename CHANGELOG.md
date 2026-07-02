# Changelog

All notable changes to Invento are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2025-06-29

### Added

- **Dashboard Today's Tasks widget** — surfaces low stock, pending POs, open counts, and pending receipts
- **Welcome onboarding** — choose demo data or empty database on first login
- **Demo data system** — load, clear, and reset ~300 products with full workflow history
- **Barcode-assisted stock count** — scan-to-increment, filters, keyboard shortcuts
- **Confirmation dialogs** — all destructive and state-changing document actions
- **Lazy-loaded movement chart** — improved dashboard performance
- **`getConfirmLabels` helper** — shared i18n for confirmation dialogs
- **Documentation** — INSTALLATION, FEATURES, CHANGELOG, LICENSE, RELEASE_NOTES_v1

### Changed

- **Dashboard simplified** — focused KPI set and streamlined layout
- **README** updated for commercial v1.0 release
- **Package version** bumped to 1.0.0

### Fixed

- Dev server cache corruption when mixing production build with Turbopack dev (`ensure-dev-cache.mjs`)
- Consistent empty states, loading feedback, and toast messages across inventory workflows

### Security

- Owner-only demo data management
- Confirmation required before delete, complete, send, receive, and cancel operations

## [0.1.0] - Pre-release

Initial development releases including:

- Product catalog, purchase orders, goods receipts/issues
- Stock transfers, counts, adjustments
- Inventory ledger and audit log
- Clerk authentication and multi-tenant organizations
- English and Croatian localization
- AI invoice parsing and Excel import
