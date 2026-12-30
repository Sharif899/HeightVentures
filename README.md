# Height Ventures

![Height Ventures cover](assets/cover.svg)

**Premium frozen foods in Osogbo, ordered on the website and confirmed on WhatsApp.**

Height Ventures is the online shop for a frozen food business in Osogbo, Nigeria. Customers browse real products and packaging options, build a cart, and send the full order to the business on WhatsApp with quantities, unit prices, line calculations and subtotal already written. The owner manages products, categories, prices, stock and orders from a protected admin area reached by direct address only. Live shop: https://heightventures.vercel.app

## Try It In One Minute

1. Open the live shop: https://heightventures.vercel.app
2. Browse the categories or open the shop page and search for what you need.
3. Open a product, choose the packaging option, set the quantity and add it to the cart.
4. Open the cart, check the lines and subtotal, then go to checkout.
5. Fill in your name, phone, delivery address and delivery area in Osogbo. WhatsApp opens to 0806 278 3258 with the full order already written. Height Ventures confirms availability, current price, delivery fee and payment on WhatsApp.

## Proof

| Proof | Verified value |
|---|---|
| Live shop | https://heightventures.vercel.app, answering with categories, popular products, retail and wholesale sections and WhatsApp ordering |
| WhatsApp number | 0806 278 3258, the public business number shown on the live shop and stored in `config/site.ts` |
| Automated tests | 34 tests in the live suite across `tests/site.test.mjs`, `tests/phase2.test.mjs` and `tests/phase3.test.mjs`, run with `npm test` |
| Server side pricing | Checkout sends only packaging identifiers and quantities. Prices, stock and totals are recalculated in the database |
| Duplicate protection | Every checkout carries an idempotency key, so the same checkout sent twice returns the same order |
| Stock rule | Stock is deducted once, only when the owner confirms an order, and restored once if a confirmed order is cancelled |
| Access rule | Public visitors can read active products. Only an active admin profile can write. The admin area is not linked from public pages |
| Money handling | Prices are stored as integer kobo in the database, never as floating point naira |
| Setup guide | `SUPABASE_SETUP.md` walks the owner through database setup without asking for secrets in chat |

## Contents

- [Problem](#problem)
- [Solution](#solution)
- [Features](#features)
- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Data Flow](#data-flow)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup](#setup)
- [Environment Variables](#environment-variables)
- [API Examples](#api-examples)
- [Security](#security)
- [Testing](#testing)
- [Reviewer Route](#reviewer-route)
- [Roadmap](#roadmap)
- [Limits](#limits)
- [Contributing](#contributing)
- [Licence](#licence)

## Problem

A frozen food business in Osogbo sells through phone calls and WhatsApp chats. That works until it does not. Customers ask what is available, what sizes exist and what each size costs, one chat at a time. The owner repeats the same answers all day, orders arrive as loose messages with missing quantities and unclear packaging, and a price quoted last week gets argued about this week.

A normal online shop with card payment does not fit either. Customers here trust WhatsApp confirmation, delivery fees depend on the area, and availability changes with stock. Forcing card checkout would lose orders. Showing fixed prices that the database does not back would create disputes.

The shop therefore has to do three things at once: show the real catalogue with real packaging and prices, turn a cart into a complete written order the owner can act on, and keep the owner in control of products, stock and confirmation without exposing the business to tampered prices.

## Solution

Height Ventures puts the catalogue and cart on the website and keeps confirmation on WhatsApp, where the business already works.

1. The owner adds categories, products, packaging options, prices and stock in the protected admin area, with product photos uploaded to secured storage.
2. Customers browse the live catalogue, search, filter by category, availability and price, sort the results and open product pages with packaging choices.
3. The cart keeps different packaging of the same product as separate lines, combines the same packaging into one line, survives a page refresh, and shows a live count in the header.
4. At checkout the customer enters name, phone, delivery address and area. The order is created on the server, where prices and stock are recalculated from the database, and an order number is issued.
5. WhatsApp opens with the verified order already written: order number, customer details, every line with packaging, quantity, unit price and line total, item count and subtotal. Delivery fee and grand total are stated as to be confirmed.
6. The owner confirms availability, delivery and payment on WhatsApp, then moves the order through its statuses in admin. Stock is deducted once at confirmation and restored once on cancellation.

The browser never decides the price. A tampered cart price is revalidated, and the database calculation is the one that reaches WhatsApp.

## Features

### Shop Front

- Home page with hero, category browsing, popular products, retail and wholesale sections, reasons to choose the business, an about section and a bulk buying WhatsApp enquiry.
- Shop page with live search across name, category and keywords, category filter, availability filter, price filter, sorting by featured, price, name and newest, and a visible result count.
- Category pages, plus about, contact, frequently asked questions, delivery, privacy and terms pages.
- Product detail pages at `/products/[slug]` with packaging options at different prices, a quantity selector, related products and breadcrumbs. Unknown product addresses return a proper not found page.
- Newest products come first in the live catalogue. Products with no active packaging option are not shown, and a product counts as available only when at least one packaging option has stock.
- Product photos come from the owner uploads in secured storage, with the shop hero image as the fallback. Category images ship in `public/images/`.
- The newsletter box is honest about its state. It does not claim a subscription succeeded before a newsletter backend exists.

### Cart And Checkout

- Cart state lives in React context and persists in browser storage under a versioned key, so the cart survives a refresh.
- Adding the same packaging again combines into one line. Different packaging stays separate. Unavailable products cannot be added.
- Quantity changes, line removal and cart clearing update line totals, subtotal and the live header count. An empty cart shows an honest empty state.
- Saved cart prices are revalidated against the current catalogue when the cart is read back, so an edited browser price does not survive.
- Checkout validates the customer name, a phone number of 10 to 15 digits, the delivery address and the delivery area in Osogbo, with a clear message for each missing field.
- The WhatsApp order message is fully written before the customer sends it. It carries the order number when the server created the order, customer details, numbered lines with packaging, quantity, unit price and line calculation, item count, subtotal, delivery fee and grand total as to be confirmed, and any additional instructions.
- The cart is not cleared by the WhatsApp handoff, so the customer can return and adjust the order.

### Owner Admin

- The admin area is protected by sign in and reached by direct address only. Public pages do not link to it, and there is no public registration page.
- The dashboard shows real counts with honest empty states. No fake revenue is ever displayed.
- The owner manages categories and products, uploads product images, sets packaging options with retail price, original price where used, wholesale price kept admin only, stock quantity, low stock threshold and stock keeping unit, and archives products instead of losing their history.
- Inventory adjustments record the previous quantity, the new quantity, the change, the reason and who made it.
- Orders are managed through seven statuses: awaiting confirmation, confirmed, processing, ready for dispatch, out for delivery, completed and cancelled.
- Payment is tracked separately through five statuses: unpaid, payment pending, partially paid, paid and refunded, with the payment method recorded.
- Every order status and payment status change is written to an order history with the previous value, the new value and the admin who made it.

### Orders And Stock

- Order creation runs through a database function. The browser sends only packaging identifiers and quantities, at most 100 lines, each quantity from 1 to 999.
- Duplicate lines for the same packaging are combined before the stock check, so splitting a line cannot bypass stock.
- Variant rows are locked while the order is validated, prices are read from the database, and each order line stores a snapshot of the product name, packaging, unit price and line total. Later price changes never rewrite an old order.
- Order numbers follow the pattern `HV-YYYYMMDD-000001` from a database sequence.
- The same checkout sent again with the same idempotency key returns the original order marked as a duplicate, including when two submissions race. Changing the cart or the details mints a fresh key.
- One phone number can create at most 5 orders in an hour through the order function. Beyond that, the customer is asked to wait or contact the business on WhatsApp.
- Stock is deducted atomically and exactly once when an order first reaches confirmed or beyond, with an audit record per line. Cancelling a deducted order restores stock exactly once, also with an audit record.
- When the backend is not configured, checkout answers honestly that the order can go on WhatsApp without an order number, and the shop shows an unavailable catalogue message instead of presenting invented prices as live stock.

## How It Works

1. The owner signs in to the admin area and adds a category, then a product with real packaging, prices and stock, and uploads a product photo.
2. The product appears in the shop because the storefront reads active categories, active unarchived products and active packaging options, newest first.
3. A customer searches or filters the shop, opens the product, picks packaging and quantity, and adds it to the cart.
4. The customer reviews the cart and checks out with name, phone, delivery address and area.
5. The server validates the details, then the database function locks the packaging rows, checks stock, recalculates every price in kobo, writes the order and its line snapshots, and returns the order number and verified lines.
6. WhatsApp opens to the business number with the verified order written out. The customer sends it, and the owner confirms availability, delivery fee and payment in the chat.
7. The owner confirms the order in admin. Stock for every line is deducted once, with audit records. The order then moves through processing, dispatch and completion, with payment status tracked alongside.
8. If a confirmed order is cancelled, stock is restored once and the history shows who cancelled it and when.

## Architecture

```mermaid
flowchart LR
  Customer[Customer browser] --> Shop[Next.js shop pages]
  Owner[Owner browser] --> Admin[Protected admin area]
  Shop --> Catalogue[Catalogue route and storefront reader]
  Shop --> Checkout[Checkout page and cart]
  Checkout --> Orders[Orders route]
  Catalogue --> Database[Supabase PostgreSQL]
  Orders -->|Create order function| Database
  Admin --> Database
  Admin --> Storage[Product image storage]
  Shop --> Storage
  Checkout -->|Verified order message| WhatsApp[WhatsApp to the business]
  Database --> Rules[Row Level Security on every table]
```

The website holds no secret key. It uses only the public project address and public key, and the database rules decide what those may read or write. Order creation and stock movement run inside database functions, so the rules hold even if a browser sends a crafted request.

## Data Flow

```mermaid
sequenceDiagram
  participant Customer
  participant Shop as Height Ventures website
  participant Server as Orders route
  participant Database as Supabase database
  participant WhatsApp
  participant Owner
  Customer->>Shop: Browse, search and open a product
  Shop->>Database: Read active categories, products and packaging
  Database-->>Shop: Live catalogue, newest first
  Customer->>Shop: Choose packaging and quantity, add to cart
  Customer->>Shop: Checkout with name, phone, address and area
  Shop->>Server: Packaging identifiers, quantities, details, idempotency key
  Server->>Server: Validate details, line count, quantities and key shape
  Server->>Database: Create order function
  Database->>Database: Lock packaging rows and combine duplicate lines
  Database->>Database: Check stock and recalculate prices in kobo
  Database->>Database: Write order, line snapshots and history
  Database-->>Server: Order number, verified lines and subtotal
  Server-->>Shop: Verified order, or the original order if duplicate
  Shop->>WhatsApp: Open chat with the full order already written
  Customer->>WhatsApp: Send the order message
  Owner->>WhatsApp: Confirm availability, delivery fee and payment
  Owner->>Database: Confirm the order in admin
  Database->>Database: Deduct stock once and write audit records
```

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 App Router with React 19 | Server rendered shop pages for speed and search visibility, with client components only where interaction needs them |
| Language | TypeScript | Product, packaging, cart and checkout shapes are typed end to end |
| Styling | Tailwind CSS 3 with PostCSS | The premium green brand system without a heavy component library |
| Icons | Lucide React | Clean consistent icons across shop and admin |
| Database | Supabase PostgreSQL | Real relational data for products, packaging, orders, stock and history |
| Sign in | Supabase Auth | Owner sign in for admin, with no public registration |
| File storage | Supabase Storage | Product photos in a secured bucket with public read and admin only writes |
| Access control | Row Level Security on every table | Public read for active catalogue rows, admin only writes, wholesale prices never public |
| Server data access | Supabase server side rendering helpers | Browser, server and middleware clients using only the public key |
| Money | Integer kobo in the database, naira formatting in the interface | Exact prices with no floating point drift |
| Ordering channel | WhatsApp deep link with a prewritten message | Confirmation stays where the business and customers already talk |
| Tests | Node built in test runner | 34 tests with no extra test framework to maintain |
| Hosting | Vercel | The live shop runs at https://heightventures.vercel.app |

## Project Structure

```text
HeightVentures/
  README.md               This file
  SUPABASE_SETUP.md       Owner setup guide for the database and admin
  SECURITY.md             Owner security, backup and recovery notes
  package.json            Scripts and dependencies
  .env.example            Public configuration names, no secret values
  config/
    site.ts               Business name, location and WhatsApp number
  app/
    page.tsx              Home page
    shop/                 Shop page with search, filters and sorting
    categories/           Category browsing
    products/[slug]/      Product detail pages
    cart/                 Cart page
    checkout/             Checkout page
    about/ contact/ faq/ delivery/ privacy/ terms/   Information pages
    admin/                Protected owner area, direct address only
    api/
      catalogue/          Live catalogue route
      orders/             Order creation route
    layout.tsx            Shared layout
    globals.css           Brand styles
    icon.svg              Site icon
  components/
    layout/               Header, footer and page chrome
    home/                 Home page sections
    products/             Product cards and detail components
    shop/                 Shop filtering client
    cart/                 Cart provider
    admin/                Admin shell, forms, inventory and order controls
    ui/                   Logo, newsletter and page hero
  lib/
    catalogue.ts          Search, filtering, sorting and related products
    cart.ts               Cart lines, totals and saved cart validation
    whatsapp.ts           Checkout validation and the order message
    orders.ts             Kobo money, statuses, verified message, idempotency key
    storefront.ts         Live catalogue reader with honest unavailable state
    admin.ts              Admin context check
    variant-draft.ts      Packaging form draft conversion
    format.ts             Naira formatting
    supabase/             Browser, server, middleware and configuration clients
  types/
    index.ts              Category, product, packaging, cart and checkout types
  supabase/
    migrations/           Database schema, rules, storage and order functions
    seed.sql              Standard category names only, no invented products
  public/images/          Category and hero images
  tests/
    site.test.mjs         Configuration, routes and secret hygiene tests
    phase2.test.mjs       Catalogue, cart, checkout and WhatsApp tests
    phase3.test.mjs       Schema, access rules, order and stock tests
    fixtures/             Catalogue fixture used by the shop tests
  assets/
    cover.svg             Cover image at the top of this README
  middleware.ts           Session refresh for the admin area
  next.config.ts          Image formats and storage image allowance
  tailwind.config.ts      Brand theme
```

## Setup

```bash
git clone https://github.com/Sharif899/HeightVentures.git
cd HeightVentures
npm install
cp .env.example .env.local
npm run dev
```

Fill `.env.local` with the public Supabase project address and public key, following `SUPABASE_SETUP.md` step by step. That guide covers creating the project, running the migration in `supabase/migrations/`, running `supabase/seed.sql` for the standard category names, checking the product image bucket, creating the first owner admin account, and testing the dashboard with a real product and a test order. Never add a service role or secret key anywhere in this project. The website does not need one.

Useful commands:
```bash
npm run dev        # local development server
npm run typecheck  # TypeScript check
npm test           # full test suite
npm run build      # production build, then npm start to run it
```

## Environment Variables

Names only. Both values are public configuration. Database rules decide what they may access.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public Supabase project address |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase key, also called the publishable key in newer dashboards |

Business contact details live in `config/site.ts`. The public WhatsApp number is 0806 278 3258. There is no service role key variable, by design.

## API Examples

Read the live catalogue:

```bash
curl https://heightventures.vercel.app/api/catalogue
```

Response shape:

```json
{
  "source": "supabase",
  "categories": [
    { "slug": "chicken", "name": "Chicken", "description": "Whole chicken and favourite portions for home and business.", "image": "/images/chicken.webp", "alt": "Chicken" }
  ],
  "products": [
    {
      "id": "<product id>",
      "slug": "<product slug>",
      "name": "<product name as entered by the owner>",
      "category": "Chicken",
      "categorySlug": "chicken",
      "description": "<owner description>",
      "keywords": [],
      "image": "<product image address>",
      "gallery": [],
      "alt": "<product name>",
      "available": true,
      "featured": false,
      "bestSeller": false,
      "createdAt": "2026-12-29",
      "packaging": [
        { "id": "<packaging id>", "label": "<packaging label>", "price": 0, "stock": 0 }
      ]
    }
  ],
  "message": ""
}
```

Product names, packaging labels, prices and stock in a real response are whatever the owner entered in admin. When the catalogue cannot be read, `source` is `unavailable`, the lists are empty, and `message` tells the customer to order on WhatsApp. Invented prices are never presented as live stock.

Create an order. The browser sends packaging identifiers and quantities only, never prices:

```bash
curl -X POST https://heightventures.vercel.app/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "details": {
      "name": "Customer Name",
      "phone": "08000000000",
      "address": "Delivery address",
      "area": "Delivery area in Osogbo",
      "instructions": ""
    },
    "items": [
      { "variantId": "<packaging id>", "quantity": 2 }
    ],
    "idempotencyKey": "<stable key for this checkout, 16 to 128 characters>"
  }'
```

Response shape, status 201 for a new order and 200 for a duplicate of the same checkout:

```json
{
  "order_id": "<order id>",
  "order_number": "HV-20261230-000001",
  "subtotal_kobo": 0,
  "item_count": 2,
  "duplicate": false,
  "items": [
    {
      "product_name": "<snapshot of the product name>",
      "packaging": "<snapshot of the packaging label>",
      "quantity": 2,
      "unit_price_kobo": 0,
      "line_total_kobo": 0
    }
  ]
}
```

Error answers are JSON with an `error` message. Invalid details return 422 with the fields to complete. An invalid cart line or checkout key returns 422. A backend that is not configured returns 503 and tells the customer to order on WhatsApp without an order number.

## Security

- **No secret key in the website.** The app uses only the public Supabase address and public key. There is no service role key in the code, the configuration example or the deployment, and a test checks that it stays that way.
- **Row Level Security everywhere.** All nine tables have it enabled: categories, products, product variants, wholesale prices, admin profiles, orders, order items, stock adjustments and order status history.
- **Public read, admin write.** Visitors can read active categories, active unarchived products and active packaging. Every write needs an authenticated user whose admin profile is active.
- **Wholesale prices stay private.** They live in their own table with admin only access, separate from the public packaging rows.
- **Server side pricing.** Order creation recalculates prices, stock and totals in the database from packaging identifiers and quantities. Browser prices are never trusted.
- **Idempotency.** The same checkout key returns the same order instead of creating a duplicate, including under a race.
- **Stock integrity.** Packaging rows are locked during order validation and confirmation. Stock deducts once at confirmation, restores once on cancellation, and every movement writes an audit record.
- **Order snapshots.** Order lines keep the product name, packaging and prices as they were at order time.
- **Abuse limits.** At most 100 order lines, quantity 1 to 999 per line, duplicate lines combined before stock checks, and at most 5 orders per phone number per hour.
- **Secured image storage.** The product image bucket allows public read and admin only insert, update and delete, with a 5 MB limit and JPEG, PNG, WebP and AVIF only.
- **Admin by direct address only.** Public pages do not link to the admin area, there is no public registration, and the session middleware guards the admin routes.
- **Owner recovery notes.** `SECURITY.md` covers owner multi factor authentication, backups, restore order and rate limit review. The owner password is never shared in chat.

## Testing

```bash
npm test
npm run typecheck
npm run build
```

The live suite holds 34 tests: 5 site tests, 16 shop tests and 13 backend tests, run with the Node built in test runner through `npm test`.

Coverage by area:

- Catalogue data completeness, case insensitive search across name, category and keywords, category filtering, price and availability filtering together, sorting, product detail lookup with related products and the not found route, and packaging selection pricing.
- Cart behaviour: adding, combining the same packaging, keeping different packaging separate, quantity totals, removal, clearing, refusing unavailable products, surviving a refresh, revalidating a tampered saved price, and a live header count with no hardcoded zero.
- Checkout validation for name, phone, address and area, and the WhatsApp message calculation with the configured business number, for both the plain and the server verified message.
- Routes exist with no dead links and responsive classes, real business configuration only, live price wording, no fake newsletter success, no secrets or service role key, and the home page sections present.
- Database schema with precise kobo money, Row Level Security on every table with public active read and admin only writes, and the secured storage bucket.
- The order function recalculating prices, storing snapshots and preventing duplicates, stock deduction only after confirmation with restock on cancellation and audit, exact kobo conversion, stable idempotency keys, stock checks and status vocabularies.
- Admin routes protected with no public registration and no service role, honest storefront fallback with order route validation, the setup guide covering owner steps without asking for secrets in chat, and wholesale prices admin only with duplicate variants combined and the phone rate limit.

## Reviewer Route

A two minute route through the live shop and the code:

1. Open https://heightventures.vercel.app and browse the categories and popular products. Note the WhatsApp number in the header.
2. Open the shop, search for a product, filter by category and availability, and sort by price.
3. Open a product, choose a packaging option, change the quantity and add it to the cart. Refresh the page and see the cart survive.
4. Go to checkout, leave a field empty to see the validation message, then complete the details and see WhatsApp open with the full order written, including the order number and line calculations.
5. Read `lib/orders.ts` for the verified message and idempotency key, then the order function in `supabase/migrations/` for server side pricing, row locking and stock rules.
6. Read the access policies in the same migration and confirm public read, admin only writes and private wholesale prices.
7. Run `npm test` and check the suite passing, then `npm run typecheck`.

## Roadmap

- Delivery fee configuration by area, so the grand total can be shown before WhatsApp confirmation.
- A newsletter backend, so the newsletter box can accept real subscriptions.
- Customer reviews on product pages, moderated by the owner.
- Order tracking for customers using the order number.
- A challenge check and stronger throttling on checkout before high volume marketing, if abuse appears.

## Limits

- Live products, packaging, prices and stock come from the database and are managed by the owner in admin. This README invents none of them.
- Height Ventures confirms availability, current price, delivery fee and payment on WhatsApp. The website subtotal is verified, but delivery fee and grand total stay to be confirmed until delivery pricing is configured.
- There is no card payment, customer account, review system or order tracking yet. Newsletter signup is not connected yet and says so.
- When the backend is not configured or cannot be reached, the shop shows an honest unavailable message and orders go to WhatsApp without an order number. No demonstration prices are presented as live stock.
- Backup depth depends on the Supabase plan. `SECURITY.md` states the export and restore routine the owner should follow before risky changes.
- There is no continuous integration workflow in this repository yet. Tests, typecheck and build are run locally and before deployment.

## Contributing

This is a client business website. Changes should protect the owner workflow and the customer order:

1. Never invent products, prices, stock, reviews or revenue. Real catalogue data comes from the owner in admin, and the seed file adds category names only.
2. Never add a service role or secret key to the code, configuration or deployment. Public configuration plus database rules is the design.
3. Keep the admin area off public navigation. It is reached by direct address only, and owner facing copy stays plain with no backend names.
4. Keep pricing server side. Any checkout change must preserve database recalculation, idempotency and the stock deduction rule.
5. Run `npm test`, `npm run typecheck` and `npm run build` before proposing a change, and report the exact results.

## Licence

No licence file is included in this repository. The code is the Height Ventures client website built by Sherif Olabode, and reuse needs the owner permission.
