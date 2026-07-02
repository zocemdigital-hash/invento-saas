# Installation Guide

This guide covers local development setup and production deployment for **Invento**.

## Requirements

| Requirement | Version |
|-------------|---------|
| Node.js | 20 or later |
| npm | 10 or later |
| PostgreSQL | 14 or later |
| Clerk account | Free tier works for development |

## 1. Clone and Install

```bash
cd invento
npm install
```

`postinstall` runs `prisma generate` automatically.

## 2. Environment Variables

Copy the example file:

```bash
cp .env.example .env
```

### Required variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (pooled, e.g. Supabase pooler) |
| `DIRECT_URL` | Direct PostgreSQL connection (for migrations) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key |

### Optional variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_APP_NAME` | Invento | Display name |
| `NEXT_PUBLIC_APP_URL` | http://localhost:3000 | Public URL |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | hr | Default UI language (`hr` or `en`) |
| `OPENAI_API_KEY` | — | Required only for AI invoice parsing |

See `.env.example` for the complete template.

## 3. Clerk Setup

1. Create an application at [dashboard.clerk.com](https://dashboard.clerk.com).
2. Copy **Publishable key** and **Secret key** into `.env`.
3. Configure paths in the Clerk Dashboard:
   - Sign-in URL: `/login`
   - Sign-up URL: `/register`
   - After sign-in: `/dashboard`
   - After sign-up: `/dashboard`

## 4. Database Setup

Ensure PostgreSQL is running and both `DATABASE_URL` and `DIRECT_URL` are set.

### Apply migrations (production / CI)

```bash
DATABASE_URL="$DIRECT_URL" npx prisma migrate deploy
```

### Apply migrations (development)

```bash
DATABASE_URL="$DIRECT_URL" npm run db:migrate
```

### Optional: seed demo organization

```bash
npm run db:seed
```

This creates a demo organization with full sample inventory. You can also load demo data from **Settings → Demo Data** or during the welcome onboarding flow.

## 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If you see an Internal Server Error after switching between `npm run build` and `npm run dev`, clear the cache:

```bash
npm run dev:clean
```

## 6. Production Build

```bash
npm run build
npm start
```

Verify before release:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## 7. First Login

1. Register a new account via `/register`.
2. Complete the **Welcome** onboarding:
   - **Load Demo Data** (recommended for evaluation), or
   - **Start with Empty Database**
3. Only organization **Owners** can load or remove demo data from Settings.

## 8. Deployment Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Set `NEXT_PUBLIC_APP_URL` to your production domain
- [ ] Run `prisma migrate deploy` against production database
- [ ] Configure Clerk production keys and allowed origins
- [ ] Enable HTTPS
- [ ] Back up PostgreSQL before first deploy

## Troubleshooting

### Migration errors

Use `DIRECT_URL` (not the pooled connection) when running migrations:

```bash
DATABASE_URL="$DIRECT_URL" npx prisma migrate deploy
```

### Missing translations in development

Missing keys log a warning in the console during development. Add the key to both `messages/en.json` and `messages/hr.json`.

### Prisma client out of date

```bash
npm run db:generate
```
