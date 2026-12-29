import { site } from "../config/site.ts";
import type { CheckoutDetails } from "../types/index.ts";

/** Money helpers. Database stores integer kobo; UI works in naira. */
export const nairaToKobo = (naira: number) => Math.round(naira * 100);
export const koboToNaira = (kobo: number) => kobo / 100;
export const formatKobo = (kobo: number) =>
  "₦" + (kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: kobo % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 });

export const ORDER_STATUSES = [
  "awaiting_confirmation",
  "confirmed",
  "processing",
  "ready_for_dispatch",
  "out_for_delivery",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["unpaid", "payment_pending", "partially_paid", "paid", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const statusLabel = (s: string) =>
  s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Stock is deducted only once, when an order first reaches confirmed or beyond. */
export function shouldDeductStock(previous: string, next: string, alreadyDeducted: boolean): boolean {
  if (alreadyDeducted) return false;
  return ["confirmed", "processing", "ready_for_dispatch", "out_for_delivery", "completed"].includes(next) &&
    previous !== next;
}
export function shouldRestock(next: string, alreadyDeducted: boolean): boolean {
  return next === "cancelled" && alreadyDeducted;
}

/** Pure mirror of the database stock check, used for tests and client hints. */
export function checkStock(lines: { name: string; packaging: string; quantity: number; stock: number }[]): string[] {
  return lines
    .filter((l) => l.quantity > l.stock)
    .map((l) => `Insufficient stock for ${l.name} (${l.packaging})`);
}

export type VerifiedOrderLine = {
  product_name: string;
  packaging: string;
  quantity: number;
  unit_price_kobo: number;
  line_total_kobo: number;
};

/** WhatsApp message built from server verified order values, with order number. */
export function buildVerifiedOrderMessage(
  orderNumber: string,
  lines: VerifiedOrderLine[],
  subtotalKobo: number,
  d: CheckoutDetails,
): string {
  const items = lines
    .map(
      (l, i) =>
        `${i + 1}. ${l.product_name}\n   Packaging: ${l.packaging}\n   Quantity: ${l.quantity}\n   Unit Price: ${formatKobo(l.unit_price_kobo)}\n   Total: ${l.quantity} x ${formatKobo(l.unit_price_kobo)} = ${formatKobo(l.line_total_kobo)}`,
    )
    .join("\n\n");
  return [
    "HEIGHT VENTURES ORDER",
    `Order Number: ${orderNumber}`,
    "",
    `Customer Name: ${d.name.trim()}`,
    `Customer Phone: ${d.phone.trim()}`,
    `Delivery Address: ${d.address.trim()}`,
    `Delivery Area: ${d.area.trim()}`,
    "",
    "ORDER ITEMS",
    "",
    items,
    "",
    `Items: ${lines.reduce((s, l) => s + l.quantity, 0)}`,
    `Subtotal: ${formatKobo(subtotalKobo)}`,
    "Delivery Fee: To Be Confirmed",
    "Grand Total: To Be Confirmed",
    ...(d.instructions?.trim() ? ["", `Additional Instructions: ${d.instructions.trim()}`] : []),
    "",
    "Please confirm product availability and delivery arrangements. Thank you.",
  ].join("\n");
}

export const verifiedOrderWhatsappLink = (
  orderNumber: string,
  lines: VerifiedOrderLine[],
  subtotalKobo: number,
  d: CheckoutDetails,
) => `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(buildVerifiedOrderMessage(orderNumber, lines, subtotalKobo, d))}`;

/** Stable idempotency key for one checkout attempt. Same cart + details reuse it. */
export function idempotencyKeyFor(fingerprint: string, stored: string | null): string {
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed.fingerprint === fingerprint && typeof parsed.key === "string" && parsed.key.length >= 16) {
        return parsed.key;
      }
    } catch {
      // fall through and mint a fresh key
    }
  }
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `hv-${rand}`;
}
export const storeIdempotencyKey = (fingerprint: string, key: string) => JSON.stringify({ fingerprint, key });
