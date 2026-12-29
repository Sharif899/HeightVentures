# Height Ventures

Premium frozen food ecommerce website for Height Ventures, Osogbo, Nigeria. Phase 3 Supabase backend, admin dashboard, inventory and orders on the Phase 1 brand and Phase 2 shopping experience.

## Stack
Next.js App Router, React, TypeScript, Tailwind CSS, Lucide React, Supabase PostgreSQL, Auth, Storage and Row Level Security via @supabase/ssr.

## Phase 2 features
Product catalogue with live search, category, availability and price filters, sorting and result count. Product detail pages at `/products/[slug]` with packaging options at different prices, quantity selector, related products and breadcrumbs. Functional cart with React Context and localStorage persistence, same packaging lines combined and different packaging kept separate, live header cart count, cart page at `/cart`. Checkout at `/checkout` validates customer and delivery details and opens WhatsApp to the number in `config/site.ts` with the full order already written, including quantities, unit prices, line calculations and subtotal. Delivery fee and grand total are stated as to be confirmed. The cart is not cleared by the WhatsApp handoff.

## Run
```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Configuration
Business contact lives in `config/site.ts`. WhatsApp is 0806 278 3258. Copy `.env.example` to `.env.local` and add only the public Supabase URL and anon key, following `SUPABASE_SETUP.md`. Never add a service role key to frontend code. This app needs no service role key.

## Limits
Products, packaging and prices in `data/demo.ts` are illustrative demonstration data, not verified inventory or selling prices. Height Ventures confirms availability, current price, delivery fee and payment on WhatsApp. Once Supabase is configured and verified products are added in admin, the shop reads live inventory. Newsletter backend, delivery fee configuration, reviews and order tracking arrive in later phases.

## Phase 3 features
Supabase SSR browser, server and middleware clients using only the public anon key. SQL migration in `supabase/migrations/` creates categories, products, product variants with integer kobo prices and per packaging stock, orders, order items with price snapshots, admin profiles, stock adjustments and order status history, with Row Level Security on every table and a secured product image storage bucket. Protected admin at `/admin` with login, dashboard, product and category management, image upload, inventory adjustments with audit, and order and payment status management. Stock deducts atomically only when an admin confirms an order and restores on cancellation. Checkout creates the order server side through the `create_order` RPC, which recalculates prices and stock from the database, prevents duplicates with an idempotency key, then opens WhatsApp with the verified order number and calculation. Setup steps are in `SUPABASE_SETUP.md`. Until Supabase is configured the shop shows the clearly labelled demonstration catalogue and `/admin` shows an honest backend not connected state.
