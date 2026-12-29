import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const orders = await import("../lib/orders.ts");
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const sql = read("supabase/migrations/202612290001_phase3_backend.sql");

test("1 schema tables and precise kobo money", () => {
  for (const t of ["categories", "products", "product_variants", "orders", "order_items", "admin_profiles", "product_variant_wholesale", "stock_adjustments", "order_status_history"]) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${t}`), t);
  }
  assert.match(sql, /retail_price_kobo bigint/);
  assert.match(sql, /subtotal_kobo bigint/);
  assert.doesNotMatch(sql, /price (real|float|double)/i);
  assert.match(sql, /stock_quantity integer not null default 0 check \(stock_quantity >= 0\)/);
  assert.match(sql, /idempotency_key text not null unique/);
});

test("2 RLS enabled everywhere with public active read and admin only writes", () => {
  for (const t of ["categories", "products", "product_variants", "admin_profiles", "orders", "order_items", "stock_adjustments", "order_status_history"]) {
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`), t);
  }
  assert.match(sql, /products_public_read[\s\S]*?active = true and archived_at is null/);
  assert.match(sql, /variants_public_read[\s\S]*?active = true/);
  assert.match(sql, /orders_admin_all[\s\S]*?public\.is_admin\(\)/);
  assert.doesNotMatch(sql, /create policy \w+ on public\.orders for (insert|all) to anon/);
  assert.match(sql, /create or replace function public\.is_admin\(\)[\s\S]*?admin_profiles/);
});

test("3 storage bucket secured admin upload public read", () => {
  assert.match(sql, /insert into storage\.buckets[\s\S]*?'product-images'/);
  assert.match(sql, /product_images_admin_insert[\s\S]*?public\.is_admin\(\)/);
  assert.match(sql, /5242880/);
  assert.match(sql, /image\/jpeg/);
});

test("4 order RPC recalculates, snapshots, duplicate prevention", () => {
  assert.match(sql, /create or replace function public\.create_order/);
  assert.match(sql, /security definer/);
  assert.match(sql, /where idempotency_key = p_idempotency_key/);
  assert.match(sql, /retail_price_kobo \* v_qty/);
  assert.match(sql, /product_name_snapshot/);
  assert.match(sql, /unit_price_kobo_snapshot/);
  assert.match(sql, /'awaiting_confirmation', 'unpaid'/);
  assert.match(sql, /Insufficient stock/);
  assert.doesNotMatch(sql.split("create or replace function public.create_order")[1].split("update_order_status")[0], /stock_quantity = stock_quantity -/);
});

test("5 stock deduction only after confirmation, restock on cancel, audit", () => {
  assert.match(sql, /update_order_status[\s\S]*?stock_deducted_at is null/);
  assert.match(sql, /Stock deducted on order confirmation/);
  assert.match(sql, /Stock restored on order cancellation/);
  assert.match(sql, /adjust_stock[\s\S]*?Stock quantity cannot be negative/);
  assert.equal(orders.shouldDeductStock("awaiting_confirmation", "confirmed", false), true);
  assert.equal(orders.shouldDeductStock("awaiting_confirmation", "awaiting_confirmation", false), false);
  assert.equal(orders.shouldDeductStock("confirmed", "processing", true), false);
  assert.equal(orders.shouldRestock("cancelled", true), true);
  assert.equal(orders.shouldRestock("cancelled", false), false);
});

test("6 pricing kobo conversion exact", () => {
  assert.equal(orders.nairaToKobo(4800), 480000);
  assert.equal(orders.nairaToKobo(1234.56), 123456);
  assert.equal(orders.koboToNaira(480000), 4800);
  assert.equal(orders.formatKobo(2090000), "₦20,900");
  assert.equal(orders.formatKobo(123456), "₦1,234.56");
});

test("7 verified WhatsApp message calculation and configured number", () => {
  const lines = [
    { product_name: "Frozen Catfish", packaging: "1kg", quantity: 3, unit_price_kobo: 480000, line_total_kobo: 1440000 },
    { product_name: "Whole Chicken", packaging: "1kg", quantity: 1, unit_price_kobo: 650000, line_total_kobo: 650000 },
  ];
  const msg = orders.buildVerifiedOrderMessage("HV-20261229-ABC123", lines, 2090000, {
    name: "Ada Bello", phone: "08060000000", address: "Ring Road", area: "Osogbo", instructions: "",
  });
  assert.match(msg, /Order Number: HV-20261229-ABC123/);
  assert.match(msg, /3 x ₦4,800 = ₦14,400/);
  assert.match(msg, /Subtotal: ₦20,900/);
  assert.match(msg, /Delivery Fee: To Be Confirmed/);
  const link = orders.verifiedOrderWhatsappLink("HV-1", lines, 2090000, { name: "A B", phone: "08060000000", address: "Ring Road", area: "Osogbo" });
  assert.ok(link.startsWith("https://wa.me/2348062783258?text="));
});

test("8 idempotency key stable for same checkout, fresh for changed cart", () => {
  const first = orders.idempotencyKeyFor("cart-a", null);
  assert.ok(first.length >= 16);
  const stored = orders.storeIdempotencyKey("cart-a", first);
  assert.equal(orders.idempotencyKeyFor("cart-a", stored), first);
  assert.notEqual(orders.idempotencyKeyFor("cart-b", stored), first);
});

test("9 stock check and status vocabularies", () => {
  assert.deepEqual(orders.checkStock([{ name: "Catfish", packaging: "1kg", quantity: 2, stock: 5 }]), []);
  assert.equal(orders.checkStock([{ name: "Catfish", packaging: "1kg", quantity: 6, stock: 5 }]).length, 1);
  assert.deepEqual([...orders.ORDER_STATUSES], ["awaiting_confirmation", "confirmed", "processing", "ready_for_dispatch", "out_for_delivery", "completed", "cancelled"]);
  assert.deepEqual([...orders.PAYMENT_STATUSES], ["unpaid", "payment_pending", "partially_paid", "paid", "refunded"]);
  assert.equal(orders.statusLabel("ready_for_dispatch"), "Ready For Dispatch");
});

test("10 admin routes protected, no public registration, no service role", () => {
  for (const p of [
    "app/admin/login/page.tsx", "app/admin/page.tsx", "app/admin/products/page.tsx",
    "app/admin/products/new/page.tsx", "app/admin/products/[id]/edit/page.tsx",
    "app/admin/categories/page.tsx", "app/admin/inventory/page.tsx",
    "app/admin/orders/page.tsx", "app/admin/orders/[id]/page.tsx", "middleware.ts",
    "lib/supabase/client.ts", "lib/supabase/server.ts", "lib/supabase/middleware.ts",
    "app/api/orders/route.ts", "SUPABASE_SETUP.md",
  ]) assert.ok(fs.existsSync(new URL("../" + p, import.meta.url)), p);
  const all = ["app/admin/login/page.tsx", "lib/supabase/server.ts", "lib/supabase/client.ts", "app/api/orders/route.ts", ".env.example"]
    .map(read).join("\n");
  assert.doesNotMatch(all, /signUp\(/);
  assert.doesNotMatch(all, /SUPABASE_SERVICE_ROLE|service_role_key\s*=/);
  assert.match(read("middleware.ts"), /\/admin\/:path\*/);
  assert.match(read("lib/supabase/middleware.ts"), /\/admin\/login/);
  assert.match(read("app/admin/layout.tsx"), /AdminDeniedState/);
  assert.match(read("app/admin/layout.tsx"), /AdminSetupState/);
});

test("11 storefront honest fallback and order API validation", () => {
  const storefront = read("lib/storefront.ts");
  assert.match(storefront, /Backend not configured yet\. Demonstration catalogue/);
  assert.match(storefront, /source: "unavailable"/);
  const api = read("app/api/orders/route.ts");
  assert.match(api, /backend_not_configured/);
  assert.match(api, /rpc\("create_order"/);
  assert.doesNotMatch(api, /unitPrice|subtotal:/);
  const checkout = read("app/checkout/page.tsx");
  assert.match(checkout, /\/api\/orders/);
  assert.match(checkout, /verifiedOrderWhatsappLink/);
  assert.match(checkout, /No order number is claimed/);
});

test("12 setup doc covers owner steps without asking for secrets in chat", () => {
  const doc = read("SUPABASE_SETUP.md");
  for (const phrase of ["Create the Supabase project", "NEXT_PUBLIC_SUPABASE_URL", "Vercel", "migration", "product-images", "admin_profiles", "Row Level Security", "Never paste a service role key into chat"]) {
    assert.ok(doc.includes(phrase), phrase);
  }
});

test("13 wholesale prices admin only, duplicate variants aggregated, phone rate limit", () => {
  assert.match(sql, /variant_wholesale_admin_all[\s\S]*?is_admin/);
  assert.doesNotMatch(sql.split("create table if not exists public.product_variants")[1].split("create table")[0], /wholesale/);
  assert.match(sql, /group by variant_id/);
  assert.match(sql, /Too many orders from this phone number/);
  assert.match(sql, /order_number_seq/);
});
