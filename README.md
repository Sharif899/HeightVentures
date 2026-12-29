# Height Ventures

Premium frozen food ecommerce website for Height Ventures, Osogbo, Nigeria. Phase 1 foundation.

## Stack
Next.js App Router, React, TypeScript, Tailwind CSS, Lucide React. Supabase is the planned Phase 2 backend.

## Run
```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Configuration
Business contact lives in `config/site.ts`. WhatsApp is 0806 278 3258. Copy `.env.example` to `.env.local` in Phase 2 and add only the public Supabase URL and anon key. Never add a service role key to frontend code.

## Phase 1 limits
Products and prices in `data/demo.ts` are illustrative demonstration data, not verified inventory. Cart, live inventory, admin, orders and newsletter backend arrive in later phases. Add to Cart explains this honestly and WhatsApp ordering works now.
