import { site } from "../config/site.ts";
import { cartCount, cartSubtotal, lineTotal } from "./cart.ts";
import type { CartLine, CheckoutDetails } from "../types/index.ts";

const money = (v: number) => "₦" + v.toLocaleString("en-NG");

export function validateCheckout(d: CheckoutDetails): Record<string, string> {
  const errors: Record<string, string> = {};
  if (d.name.trim().length < 2) errors.name = "Enter your full name.";
  const digits = d.phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) errors.phone = "Enter a valid phone number.";
  if (d.address.trim().length < 5) errors.address = "Enter your delivery address.";
  if (d.area.trim().length < 2) errors.area = "Enter your delivery area in Osogbo.";
  return errors;
}

export function buildOrderMessage(lines: CartLine[], d: CheckoutDetails): string {
  const items = lines
    .map(
      (l, i) =>
        `${i + 1}. ${l.name}\n   Packaging: ${l.packagingLabel}\n   Quantity: ${l.quantity}\n   Unit Price: ${money(l.unitPrice)}\n   Total: ${l.quantity} x ${money(l.unitPrice)} = ${money(lineTotal(l))}`,
    )
    .join("\n\n");
  return [
    "HEIGHT VENTURES ORDER",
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
    `Items: ${cartCount(lines)}`,
    `Subtotal: ${money(cartSubtotal(lines))}`,
    "Delivery Fee: To Be Confirmed",
    "Grand Total: To Be Confirmed",
    ...(d.instructions?.trim() ? ["", `Additional Instructions: ${d.instructions.trim()}`] : []),
    "",
    "Please confirm product availability and delivery arrangements. Thank you.",
  ].join("\n");
}

export const orderWhatsappLink = (lines: CartLine[], d: CheckoutDetails) =>
  `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(buildOrderMessage(lines, d))}`;
