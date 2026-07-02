# Invento

**Smart Inventory Management**

Production-ready inventory platform for restaurants, hotels, cafés, bars, warehouses, and retail. Track products, purchase orders, receipts, issues, transfers, stock counts, and adjustments — with full audit trail and bilingual UI (English / Croatian).

## Quick Start

```bash
npm install
cp .env.example .env
# Configure DATABASE_URL, DIRECT_URL, and Clerk keys in .env
DATABASE_URL="$DIRECT_URL" npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). New organizations complete onboarding to load demo data or start with an empty database.

## Documentation

| Document | Description |
|----------|-------------|
| [INSTALLATION.md](./INSTALLATION.md) | Step-by-step setup for development and production |
| [FEATURES.md](./FEATURES.md) | Full feature list and workflows |
| [CHANGELOG.md](./CHANGELOG.md) | Version history |
| [RELEASE_NOTES_v1.md](./RELEASE_NOTES_v1.md) | v1.0 release highlights |
| [LICENSE.md](./LICENSE.md) | Commercial license terms |

## Business Profiles

Invento adapts labels and demo data to your business type:

- Restaurant · Hotel · Café · Bar · Warehouse · Retail

Configure under **Settings → Business Profile**.

## Tech Stack

- **Next.js 15** · **TypeScript** · **Tailwind CSS v4** · **shadcn/ui**
- **Prisma** · **PostgreSQL** · **Clerk**
- **React Hook Form** · **Zod** · **Recharts** · **Sonner**

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |

## License

Commercial software — see [LICENSE.md](./LICENSE.md).
