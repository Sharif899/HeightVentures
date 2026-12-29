import type { CartLine, Product } from "../types/index.ts";

export const CART_STORAGE_KEY = "heightventures.cart.v1";
const clampQty = (q: number) => Math.max(1, Math.min(999, Math.floor(q) || 1));

export function addToCart(lines: CartLine[], product: Product, packagingId: string, quantity = 1): CartLine[] {
  if (!product.available) return lines;
  const option = product.packaging.find((o) => o.id === packagingId) ?? product.packaging[0];
  const existing = lines.find((l) => l.productId === product.id && l.packagingId === option.id);
  if (existing) {
    return lines.map((l) => (l === existing ? { ...l, quantity: clampQty(l.quantity + quantity) } : l));
  }
  return [
    ...lines,
    {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      alt: product.alt,
      packagingId: option.id,
      packagingLabel: option.label,
      unitPrice: option.price,
      quantity: clampQty(quantity),
    },
  ];
}

export const setQuantity = (lines: CartLine[], productId: string, packagingId: string, quantity: number): CartLine[] =>
  quantity <= 0
    ? removeLine(lines, productId, packagingId)
    : lines.map((l) => (l.productId === productId && l.packagingId === packagingId ? { ...l, quantity: clampQty(quantity) } : l));

export const removeLine = (lines: CartLine[], productId: string, packagingId: string): CartLine[] =>
  lines.filter((l) => !(l.productId === productId && l.packagingId === packagingId));

export const lineTotal = (l: CartLine) => l.unitPrice * l.quantity;
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + lineTotal(l), 0);
export const cartCount = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.quantity, 0);

export const serializeCart = (lines: CartLine[]) => JSON.stringify(lines);

/** Parse stored cart and revalidate every line against the live catalogue, so stale or tampered prices never survive a refresh. */
export function parseCart(raw: string | null, products: Product[]): CartLine[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: CartLine[] = [];
    for (const item of parsed) {
      const product = products.find((p) => p.id === item?.productId);
      if (!product || !product.available) continue;
      const option = product.packaging.find((o) => o.id === item?.packagingId);
      if (!option) continue;
      const qty = clampQty(Number(item.quantity));
      const existing = out.find((l) => l.productId === product.id && l.packagingId === option.id);
      if (existing) existing.quantity = clampQty(existing.quantity + qty);
      else
        out.push({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.image,
          alt: product.alt,
          packagingId: option.id,
          packagingLabel: option.label,
          unitPrice: option.price,
          quantity: qty,
        });
    }
    return out;
  } catch {
    return [];
  }
}
