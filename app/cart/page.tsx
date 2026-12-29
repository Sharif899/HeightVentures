"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import { useCart } from "@/components/cart/CartProvider";
import { naira } from "@/lib/format";
import { lineTotal } from "@/lib/cart";

export default function CartPage() {
  const { lines, count, subtotal, ready, updateQuantity, remove, clear } = useCart();
  return (
    <>
      <PageHero eyebrow="Your Cart" title="Shopping Cart" text="Review your frozen foods, adjust quantities, then send your order to Height Ventures on WhatsApp." image="/images/hero.webp" alt="Frozen foods on ice" />
      <section className="section pt-10">
        {!ready ? (
          <p role="status" className="rounded-[1.6rem] bg-ice px-6 py-14 text-center text-lg font-bold text-navy">Loading your cart...</p>
        ) : lines.length === 0 ? (
          <div className="rounded-[1.6rem] bg-ice px-6 py-16 text-center">
            <ShoppingBasket size={52} className="mx-auto text-emeraldbrand" />
            <h2 className="mt-5 text-3xl font-black text-navy">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-lg">Add frozen chicken, turkey, fish, seafood, meat or vegetables and they will appear here.</p>
            <Link href="/shop" className="btn-primary mt-7">Shop Now <ArrowRight size={17} /></Link>
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
            <div className="grid gap-4">
              {lines.map((line) => (
                <article key={`${line.productId}-${line.packagingId}`} className="flex gap-4 rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-soft">
                  <Link href={`/products/${line.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl sm:h-28 sm:w-28">
                    <Image src={line.image} alt={line.alt} fill sizes="112px" className="object-cover" />
                  </Link>
                  <div className="min-w-0 grow">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-extrabold text-navy"><Link href={`/products/${line.slug}`} className="hover:text-deep">{line.name}</Link></h2>
                        <p className="text-sm font-semibold text-slate-500">Packaging: {line.packagingLabel}</p>
                        <p className="text-sm font-semibold text-slate-500">Unit price: {naira(line.unitPrice)} <span className="font-normal">(illustrative)</span></p>
                      </div>
                      <button onClick={() => remove(line.productId, line.packagingId)} aria-label={`Remove ${line.name} ${line.packagingLabel} from cart`} className="iconbtn shrink-0 text-red-600 hover:bg-red-50"><Trash2 size={18} /></button>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center rounded-full border border-slate-200" role="group" aria-label={`Quantity for ${line.name} ${line.packagingLabel}`}>
                        <button aria-label="Decrease quantity" onClick={() => updateQuantity(line.productId, line.packagingId, line.quantity - 1)} className="iconbtn h-9 w-9"><Minus size={15} /></button>
                        <span className="min-w-9 text-center font-black text-navy">{line.quantity}</span>
                        <button aria-label="Increase quantity" onClick={() => updateQuantity(line.productId, line.packagingId, line.quantity + 1)} className="iconbtn h-9 w-9"><Plus size={15} /></button>
                      </div>
                      <p className="font-bold text-slate-500">{line.quantity} x {naira(line.unitPrice)} = <span className="text-xl font-black text-deep">{naira(lineTotal(line))}</span></p>
                    </div>
                  </div>
                </article>
              ))}
              <button onClick={clear} className="justify-self-start font-bold text-red-600 hover:underline">Clear entire cart</button>
            </div>
            <aside className="rounded-[1.6rem] bg-navy p-6 text-white shadow-soft lg:sticky lg:top-36">
              <h2 className="text-2xl font-black">Order Summary</h2>
              <dl className="mt-5 grid gap-3 font-semibold">
                <div className="flex justify-between"><dt>Items</dt><dd>{count}</dd></div>
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{naira(subtotal)}</dd></div>
                <div className="flex justify-between text-white/80"><dt>Delivery fee</dt><dd>To be confirmed</dd></div>
                <div className="border-t border-white/20 pt-3 flex justify-between text-lg font-black"><dt>Grand total</dt><dd>To be confirmed</dd></div>
              </dl>
              <p className="mt-4 text-sm text-white/80">Prices are illustrative demonstration prices. Height Ventures confirms availability, current price and delivery fee on WhatsApp.</p>
              <Link href="/checkout" className="btn-primary mt-6 w-full justify-center">Proceed to Checkout <ArrowRight size={17} /></Link>
              <Link href="/shop" className="mt-3 flex w-full justify-center rounded-full border-2 border-white/30 px-6 py-3 font-bold transition hover:bg-white/10">Continue Shopping</Link>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
