# Height Ventures

Premium frozen food ecommerce website for Height Ventures, Osogbo, Nigeria. Phase 2 shopping experience on the Phase 1 brand foundation.

## Stack
Next.js App Router, React, TypeScript, Tailwind CSS, Lucide React. Supabase is the planned backend for a later phase. No database is connected yet.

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
Business contact lives in `config/site.ts`. WhatsApp is 0806 278 3258. Copy `.env.example` to `.env.local` in a later phase and add only the public Supabase URL and anon key. Never add a service role key to frontend code.

## Limits
Products, packaging and prices in `data/demo.ts` are illustrative demonstration data, not verified inventory or selling prices. Height Ventures confirms availability, current price, delivery fee and payment on WhatsApp. Live inventory, admin, order management and newsletter backend arrive in later phases.
