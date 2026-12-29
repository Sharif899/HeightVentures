import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const { products, categories } = await import("./fixtures/catalogue.ts");
const { filterProducts, searchProducts, findProduct, relatedProducts, basePrice } = await import("../lib/catalogue.ts");
const cart = await import("../lib/cart.ts");
const wa = await import("../lib/whatsapp.ts");
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const bySlug = (s) => products.find((p) => p.slug === s);

test("1 products display data complete", () => {
  assert.ok(products.length >= 14);
  for (const p of products) { assert.ok(p.slug && p.description && p.image && p.packaging.length >= 1); for (const o of p.packaging) assert.ok(o.price > 0); }
  assert.equal(new Set(products.map((p) => p.slug)).size, products.length);
  for (const c of categories) assert.ok(products.some((p) => p.categorySlug === c.slug), c.slug);
});
test("2 search name category keyword case insensitive", () => {
  assert.ok(searchProducts(products, "CATFISH").some((p) => p.slug === "frozen-catfish"));
  assert.ok(searchProducts(products, "seafood").length >= 2);
  assert.ok(searchProducts(products, "pepper soup").length >= 3);
  assert.equal(searchProducts(products, "zzzznope").length, 0);
});
test("3 category filtering", () => {
  const fish = filterProducts(products, { categorySlug: "fish" });
  assert.ok(fish.length >= 2 && fish.every((p) => p.categorySlug === "fish"));
});
test("4 price and availability filtering together", () => {
  const out = filterProducts(products, { minPrice: 5000, maxPrice: 8000, availability: "available" });
  assert.ok(out.length > 0 && out.every((p) => basePrice(p) >= 5000 && basePrice(p) <= 8000 && p.available));
  assert.ok(filterProducts(products, { availability: "unavailable" }).every((p) => !p.available));
  const combo = filterProducts(products, { query: "turkey", categorySlug: "turkey", availability: "available" });
  assert.deepEqual(combo.map((p) => p.slug), ["turkey-wings"]);
});
test("5 sorting", () => {
  const asc = filterProducts(products, { sort: "priceAsc" }).map(basePrice);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const desc = filterProducts(products, { sort: "priceDesc" }).map(basePrice);
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
  const names = filterProducts(products, { sort: "nameAsc" }).map((p) => p.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  const newest = filterProducts(products, { sort: "newest" });
  assert.equal(newest[0].createdAt, products.map((p) => p.createdAt).sort().at(-1));
  assert.ok(filterProducts(products, { sort: "featured" })[0].featured);
});
test("6 product detail slug and related and 404 route", () => {
  assert.equal(findProduct(products, "frozen-catfish").name, "Frozen Catfish");
  assert.equal(findProduct(products, "does-not-exist"), undefined);
  assert.ok(relatedProducts(products, bySlug("frozen-catfish")).every((p) => p.categorySlug === "fish"));
  assert.match(read("app/products/[slug]/page.tsx"), /notFound\(\)/);
  assert.ok(fs.existsSync(new URL("../app/products/[slug]/not-found.tsx", import.meta.url)));
});
test("7 packaging selection price", () => {
  const catfish = bySlug("frozen-catfish");
  const lines = cart.addToCart([], catfish, "2kg", 1);
  assert.equal(lines[0].packagingLabel, "2kg"); assert.equal(lines[0].unitPrice, 9200);
  assert.notEqual(catfish.packaging[0].price, catfish.packaging[2].price);
});
test("8 9 10 add combine same packaging separate different", () => {
  const catfish = bySlug("frozen-catfish");
  let lines = cart.addToCart([], catfish, "1kg", 1);
  lines = cart.addToCart(lines, catfish, "1kg", 2);
  assert.equal(lines.length, 1); assert.equal(lines[0].quantity, 3);
  lines = cart.addToCart(lines, catfish, "2kg", 1);
  assert.equal(lines.length, 2);
});
test("11 quantity totals and 12 remove clear", () => {
  const catfish = bySlug("frozen-catfish"); const chicken = bySlug("whole-chicken");
  let lines = cart.addToCart(cart.addToCart([], catfish, "1kg", 3), chicken, "1kg", 1);
  assert.equal(cart.cartSubtotal(lines), 3 * 4800 + 6500);
  assert.equal(cart.cartCount(lines), 4);
  lines = cart.setQuantity(lines, catfish.id, "1kg", 1);
  assert.equal(cart.cartSubtotal(lines), 4800 + 6500);
  lines = cart.removeLine(lines, chicken.id, "1kg");
  assert.equal(lines.length, 1);
  assert.equal(cart.setQuantity(lines, catfish.id, "1kg", 0).length, 0);
});
test("unavailable cannot be added", () => {
  const turkey = bySlug("turkey-portions");
  assert.equal(turkey.available, false);
  assert.equal(cart.addToCart([], turkey, "1kg", 1).length, 0);
});
test("13 cart survives refresh and tampered price revalidated", () => {
  const catfish = bySlug("frozen-catfish");
  const lines = cart.addToCart([], catfish, "1kg", 2);
  const restored = cart.parseCart(cart.serializeCart(lines), products);
  assert.deepEqual(restored, lines);
  const tampered = JSON.stringify([{ ...lines[0], unitPrice: 1, name: "Free" }]);
  const fixed = cart.parseCart(tampered, products);
  assert.equal(fixed[0].unitPrice, 4800); assert.equal(fixed[0].name, "Frozen Catfish");
  assert.deepEqual(cart.parseCart("not json", products), []);
  assert.match(read("components/cart/CartProvider.tsx"), /localStorage/);
});
test("14 header cart count live and no hardcoded zero", () => {
  const h = read("components/layout/Header.tsx");
  assert.match(h, /useCart/); assert.match(h, /href="\/cart"/); assert.doesNotMatch(h, />0</);
});
test("15 empty cart state", () => {
  assert.match(read("app/cart/page.tsx"), /Your cart is empty/);
  assert.match(read("app/cart/page.tsx"), /Shop Now/);
});
test("16 checkout validation", () => {
  assert.ok(Object.keys(wa.validateCheckout({ name: "", phone: "12", address: "", area: "" })).length >= 4);
  assert.deepEqual(wa.validateCheckout({ name: "Ada Bello", phone: "08062783258", address: "Ring Road Osogbo", area: "Ring Road" }), {});
});
test("17 18 whatsapp message calculation and configured number", () => {
  const catfish = bySlug("frozen-catfish"); const chicken = bySlug("whole-chicken");
  const lines = cart.addToCart(cart.addToCart([], catfish, "1kg", 3), chicken, "1kg", 1);
  const details = { name: "Ada Bello", phone: "08062783258", address: "Ring Road Osogbo", area: "Ring Road", instructions: "Call on arrival" };
  const msg = wa.buildOrderMessage(lines, details);
  for (const x of ["HEIGHT VENTURES ORDER", "Frozen Catfish", "Packaging: 1kg", "Quantity: 3", "3 x ₦4,800 = ₦14,400", "Whole Chicken", "Subtotal: ₦20,900", "Delivery Fee: To Be Confirmed", "Grand Total: To Be Confirmed", "Ada Bello", "Ring Road Osogbo", "Call on arrival"]) assert.ok(msg.includes(x), x);
  const link = wa.orderWhatsappLink(lines, details);
  assert.ok(link.startsWith("https://wa.me/2348062783258?text="));
  assert.equal(decodeURIComponent(link.split("?text=")[1]), msg);
});
test("19 20 routes exist no dead phase links responsive classes", () => {
  for (const r of ["cart/", "checkout/", "products/[slug]/"]) assert.ok(fs.existsSync(new URL(`../app/${r}page.tsx`, import.meta.url)), r);
  const shop = read("components/shop/ShopClient.tsx");
  assert.match(shop, /No products match/); assert.match(shop, /Clear Filters/); assert.match(shop, /products.*found|product.*found/);
  assert.doesNotMatch(read("components/products/Cards.tsx"), /Cart arrives in Phase 2/);
});
