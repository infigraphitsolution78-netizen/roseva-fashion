# ROSÉVA — Premium Women's Fashion E-Commerce

**Beautifully You.** A complete, production-ready fashion storefront with a fully dynamic admin panel.

## Tech Stack

- **Next.js 16** (App Router) · **TypeScript** · **Tailwind CSS v4**
- **Prisma 6** ORM · **PostgreSQL** (local embedded dev DB / Supabase in production)
- **Framer Motion**, **React Hook Form + Zod**, **Lucide icons**, **jose** sessions, **bcryptjs**
- Media uploads to local `/public/uploads` (Cloudinary-ready structure)

## Quick Start (local development)

```bash
npm install

# 1. Start the embedded PostgreSQL dev database (keeps running in foreground)
npm run db            # postgres://roseva:roseva@localhost:55432/roseva

# 2. In another terminal: run migrations + seed
npm run setup         # prisma migrate dev && tsx prisma/seed.ts

# 3. Start the app
npm run dev           # http://localhost:3000
```

Seeded admin login: **admin@roseva.in / Roseva@123** → `/admin`
(override with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars before seeding)

## Environment Variables

See `.env.example`. Key ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (local embedded DB or Supabase) |
| `AUTH_SECRET` | Signs admin session JWTs — set a long random value in production |
| `CLOUDINARY_*` | Optional — when set, media uploads go to Cloudinary |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for SEO/sitemap |

## Project Structure

```
src/
  app/
    (storefront routes)/        # shop, category, product, checkout, bag, etc.
    admin/                      # admin panel (login + dashboard modules)
    api/                        # public REST APIs (products, orders, search…)
    api/admin/                  # authenticated admin APIs
    sitemap.ts / robots.ts
  components/
    storefront/                 # header, footer, product card, cart drawer, sections
    sections/                   # dynamic page-section renderer + interactive bits
    admin/                      # admin UI kit
  lib/
    prisma.ts  auth.ts  catalog.ts  pricing.ts  settings.ts  defaults.ts …
prisma/
  schema.prisma  seed.ts  migrations/
scripts/
  dev-db.mjs      # embedded PostgreSQL for local dev
  gen-images.mjs  # regenerates /public/demo SVG placeholders
public/demo/      # local demo images (SVG placeholders — replace with real photography)
```

## Key Commands

```bash
npm run dev         # dev server
npm run db          # local postgres
npm run seed        # re-seed demo data (idempotent)
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run build       # production build
```

## Deployment (Vercel + Supabase)

1. Create a Supabase project → copy the Postgres connection string into `DATABASE_URL`.
2. Set `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, and optionally `CLOUDINARY_*` in Vercel env vars.
3. `npx prisma migrate deploy` against the production DB, then `npx tsx prisma/seed.ts` (or create the admin manually).
4. `vercel deploy` / connect the repo.

Media uploaded via the admin panel is stored in `public/uploads` (ephemeral on Vercel — configure Cloudinary env vars for persistent storage).

## Admin Panel Modules

Dashboard · Products · Categories · Collections · Inventory · Orders · Customers · Coupons · Offers · Homepage Builder · Page Builder · Navigation · Banners · Media Library · Reviews · Blog · Lookbook · Size Guides · Shipping · Payments · Theme Customizer · SEO · Website Settings · Enquiries · Subscribers · Admin Users · Roles · Activity Logs.

All storefront content (homepage sections, banners, navigation, footer, theme colors/fonts, announcement bar, shipping & payment settings, SEO defaults) is editable from the admin and rendered dynamically — no redeploy needed for content changes.

## Notes & Limitations

- Demo product/category imagery uses locally generated SVG placeholders in `/public/demo` — replace with licensed photography via the admin Media Library.
- Online payment is architecturally ready but disabled until gateway credentials are configured (COD works fully).
- Reviews submitted on the storefront enter `pending` moderation before appearing publicly.
