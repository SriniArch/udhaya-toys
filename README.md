# Udhaya Wooden Toys — E-commerce Storefront & Admin

A single-brand wooden toys e-commerce store for the Indian market (`INR ₹`), built with **React**, **Vite**, **Redux**, and **Cloudflare Workers + D1 + R2** with **WhatsApp ordering**.

## Architecture

- **Frontend:** React 17, Vite 5, React Router 5, Redux + Redux-Saga + Redux-Persist (cart persistence), Sass.
- **Backend & Hosting:** Cloudflare Workers serving static assets from `dist/` and REST APIs under `/api/*`.
- **Database:** Cloudflare D1 (`DB` binding) with integer paise (`price_paise`, `total_paise`) for all monetary values.
- **Media Storage:** Cloudflare R2 (`PRODUCT_IMAGES` binding) for multi-image product uploads, served via `PUBLIC_IMAGE_BASE_URL` or `/media/*`.
- **Order Flow:** Customers submit delivery details to `POST /api/orders`, creating a `PENDING_CONFIRMATION` order in D1 with server-calculated totals and an idempotency key, then open a prefilled `wa.me` WhatsApp message. Inventory is reserved/decremented transactionally only when an admin confirms the order.

## Environment Variables & Secrets

### Worker Secrets (never commit)
- `ADMIN_SESSION_SECRET` — Random secret (at least 32 characters) used to sign HMAC-SHA256 admin session cookies.
  - Local dev: copy `.dev.vars.example` to `.dev.vars` and set `ADMIN_SESSION_SECRET`.
  - Production: `npx wrangler secret put ADMIN_SESSION_SECRET`

### Worker Vars (`wrangler.toml`)
- `PUBLIC_IMAGE_BASE_URL` — Optional custom public domain for your R2 bucket (e.g. `https://images.udhayatoys.in`). Leave empty to serve uploaded images through the Worker's `/media/*` route.
- `SITE_URL` — Canonical site origin used in `/sitemap.xml` and `/robots.txt`.

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.dev.vars`:**
   ```bash
   cp .dev.vars.example .dev.vars
   ```

3. **Apply D1 migrations & seed local data:**
   ```bash
   npm run db:migrate:local
   npm run db:seed:local
   ```
   Local dev admin created by `seeds/seed.local.sql`:
   - Email: `admin@udhayatoys.in`
   - Password: `UdhayaAdmin2026`

4. **Build frontend & run Cloudflare Worker + Vite:**
   - Option A (Full Worker + D1 + R2 locally):
     ```bash
     npm run build
     npm run dev:worker
     ```
   - Option B (Hot-reload Vite + local Worker API proxy):
     - Terminal 1: `npm run dev:worker` (runs on `http://127.0.0.1:8787`)
     - Terminal 2: `npm run dev` (runs on `http://localhost:3000` and proxies `/api` & `/media` to `8787`)

5. **Run tests & production build:**
   ```bash
   npm test
   npm run build
   ```

## Cloudflare Production Deployment

1. **Create D1 database & R2 bucket:**
   ```bash
   npx wrangler d1 create wooden-toys
   npx wrangler r2 bucket create wooden-toys-images
   ```
   Update `database_id` in `wrangler.toml` with the ID returned by `wrangler d1 create`.

2. **Set production secret:**
   ```bash
   npx wrangler secret put ADMIN_SESSION_SECRET
   ```

3. **Apply remote migrations & seed catalog:**
   ```bash
   npm run db:migrate:remote
   npx wrangler d1 execute DB --remote --file=./seeds/seed.sql
   ```

4. **Create a production admin user:**
   ```bash
   node scripts/create-admin-sql.mjs you@yourdomain.com "YourStrongPassword!" "Store Admin" > /tmp/admin.sql
   npx wrangler d1 execute DB --remote --file=/tmp/admin.sql
   rm /tmp/admin.sql
   ```

5. **Deploy:**
   ```bash
   npm run deploy
   ```
   Or connect this GitHub repository to **Cloudflare Workers Builds** with:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
