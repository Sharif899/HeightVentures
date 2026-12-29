"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle, ShoppingBasket } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import { useCart } from "@/components/cart/CartProvider";
import { naira } from "@/lib/format";
import { lineTotal } from "@/lib/cart";
import { buildOrderMessage, orderWhatsappLink, validateCheckout } from "@/lib/whatsapp";
import { idempotencyKeyFor, storeIdempotencyKey, verifiedOrderWhatsappLink } from "@/lib/orders";
import type { CheckoutDetails } from "@/types";

const inputCls = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-navy outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30";
const empty: CheckoutDetails = { name: "", phone: "", address: "", area: "", instructions: "" };

export default function CheckoutPage() {
  const { lines, count, subtotal, ready, notify } = useCart();
  const [details, setDetails] = useState<CheckoutDetails>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");
  const message = useMemo(() => buildOrderMessage(lines, details), [lines, details]);
  const set = (key: keyof CheckoutDetails) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...details, [key]: e.target.value };
    setDetails(next);
    if (touched) setErrors(validateCheckout(next));
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setOrderError("");
    const found = validateCheckout(details);
    setErrors(found);
    if (Object.keys(found).length > 0) { notify("Please complete the highlighted checkout details."); return; }
    if (lines.length === 0) { notify("Your cart is empty."); return; }
    if (submitting) return;
    setSubmitting(true);
    try {
      const fingerprint = JSON.stringify({ lines: lines.map((l) => [l.packagingId, l.quantity]), details });
      let stored: string | null = null;
      try { stored = window.sessionStorage.getItem("heightventures.checkoutKey"); } catch { /* ignore */ }
      const key = idempotencyKeyFor(fingerprint, stored);
      try { window.sessionStorage.setItem("heightventures.checkoutKey", storeIdempotencyKey(fingerprint, key)); } catch { /* ignore */ }
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: key, details, items: lines.map((l) => ({ variantId: l.packagingId, quantity: l.quantity })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data.code === "backend_not_configured") {
        // Phase 2 handoff stays available until the backend is connected.
        // No order number is claimed.
        window.open(orderWhatsappLink(lines, details), "_blank", "noopener,noreferrer");
        notify("WhatsApp opened with your order written. Review it and press Send in WhatsApp.");
        return;
      }
      if (!res.ok || !data.order_number) {
        const text = data.error || "We could not create your order. Please try again.";
        setOrderError(text);
        notify(text);
        return;
      }
      window.open(verifiedOrderWhatsappLink(data.order_number, data.items, data.subtotal_kobo, details), "_blank", "noopener,noreferrer");
      notify(`Order ${data.order_number} created. Review it in WhatsApp and press Send. Height Ventures will confirm availability and delivery.`);
    } catch {
      const text = "Network error. Your order was not created. Please try again.";
      setOrderError(text);
      notify(text);
    } finally {
      setSubmitting(false);
    }
  };
  const field = (key: keyof CheckoutDetails, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`checkout-${key}`} className="font-extrabold text-navy">{label}</label>
      <input id={`checkout-${key}`} value={details[key] ?? ""} onChange={set(key)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `error-${key}` : undefined} className={`${inputCls} mt-1 ${errors[key] ? "border-red-400" : ""}`} {...props} />
      {errors[key] && <p id={`error-${key}`} role="alert" className="mt-1 font-semibold text-red-600">{errors[key]}</p>}
    </div>
  );
  return (
    <>
      <PageHero eyebrow="Checkout" title="Send Your Order on WhatsApp" text="Add your delivery details and we will write the full order with calculations, ready for you to review and send." image="/images/hero.webp" alt="Frozen foods on ice" />
      <section className="section pt-10">
        {!ready ? (
          <p role="status" className="rounded-[1.6rem] bg-ice px-6 py-14 text-center text-lg font-bold text-navy">Loading your cart...</p>
        ) : lines.length === 0 ? (
          <div className="rounded-[1.6rem] bg-ice px-6 py-16 text-center">
            <ShoppingBasket size={52} className="mx-auto text-emeraldbrand" />
            <h2 className="mt-5 text-3xl font-black text-navy">Your cart is empty</h2>
            <p className="mt-2 text-lg">Add products to your cart before checkout.</p>
            <Link href="/shop" className="btn-primary mt-7">Shop Now</Link>
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-2">
            <form onSubmit={submit} noValidate className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
              <h2 className="text-2xl font-black text-navy">Your Delivery Details</h2>
              <div className="mt-5 grid gap-4">
                {field("name", "Customer Full Name", { autoComplete: "name", placeholder: "Your full name" })}
                {field("phone", "Customer Phone Number", { autoComplete: "tel", inputMode: "tel", placeholder: "0800 000 0000" })}
                {field("address", "Delivery Address", { autoComplete: "street-address", placeholder: "House, street and landmark" })}
                {field("area", "Delivery Area in Osogbo", { placeholder: "Ring Road, Dada Estate, Oke Fia" })}
                <div>
                  <label htmlFor="checkout-instructions" className="font-extrabold text-navy">Additional Instructions <span className="font-semibold text-slate-500">(optional)</span></label>
                  <textarea id="checkout-instructions" value={details.instructions} onChange={set("instructions")} rows={3} placeholder="Call on arrival, preferred time, anything else" className={`${inputCls} mt-1`} />
                </div>
              </div>
              {orderError && <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{orderError}</p>}
              <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full justify-center text-lg disabled:opacity-50"><MessageCircle size={20} /> {submitting ? "Creating your order..." : "Send Order on WhatsApp"}</button>
              <p className="mt-3 text-center text-sm font-semibold text-slate-500">WhatsApp opens with your order already written. You review it and press Send. Your order is confirmed only after Height Ventures replies.</p>
              <Link href="/cart" className="mt-4 inline-flex items-center gap-2 font-bold text-deep hover:underline"><ArrowLeft size={16} /> Back to Cart</Link>
            </form>
            <div className="grid gap-6">
              <aside className="rounded-[1.6rem] bg-navy p-6 text-white shadow-soft">
                <h2 className="text-2xl font-black">Order Summary</h2>
                <ul className="mt-4 grid gap-3">
                  {lines.map((l) => (
                    <li key={`${l.productId}-${l.packagingId}`} className="flex justify-between gap-3 font-semibold">
                      <span>{l.name} <span className="text-white/70">({l.packagingLabel})</span><br /><span className="text-sm text-white/70">{l.quantity} x {naira(l.unitPrice)}</span></span>
                      <span className="font-black">{naira(lineTotal(l))}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 grid gap-2 border-t border-white/20 pt-4 font-semibold">
                  <div className="flex justify-between"><dt>Items</dt><dd>{count}</dd></div>
                  <div className="flex justify-between"><dt>Subtotal</dt><dd>{naira(subtotal)}</dd></div>
                  <div className="flex justify-between text-white/80"><dt>Delivery fee</dt><dd>To be confirmed</dd></div>
                  <div className="flex justify-between font-black"><dt>Grand total</dt><dd>To be confirmed</dd></div>
                </dl>
              </aside>
              <div className="rounded-[1.6rem] border border-emerald-100 bg-emerald-50 p-6">
                <h2 className="font-black text-navy">Your WhatsApp message preview</h2>
                <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-700">{message}</pre>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
