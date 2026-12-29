"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, MessageCircle, Minus, Plus, ShoppingCart, Snowflake } from "lucide-react";
import type { Product } from "@/types";
import { naira } from "@/lib/format";
import { whatsappLink } from "@/config/site";
import { useCart } from "@/components/cart/CartProvider";

export default function ProductDetails({ product, notice }: { product: Product; notice?: string }) {
  const { add } = useCart();
  const [packagingId, setPackagingId] = useState(product.packaging[0].id);
  const [quantity, setQuantity] = useState(1);
  const option = product.packaging.find((o) => o.id === packagingId) ?? product.packaging[0];
  const discount = option.originalPrice ? Math.round((1 - option.price / option.originalPrice) * 100) : 0;
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-emeraldbrand">{product.category}</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight text-navy sm:text-5xl">{product.name}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className={`badge ${product.available ? "bg-emeraldbrand" : "bg-red-600"}`}>{product.available ? "Available" : "Out of stock"}</span>
        {product.bestSeller && <span className="badge bg-navy">Best Seller</span>}
        {discount > 0 && <span className="badge bg-emeraldbrand">Save {discount}%</span>}
        <span className="flex items-center gap-1 text-sm font-semibold text-slate-500"><Snowflake size={15} className="text-emeraldbrand" /> Keep frozen</span>
      </div>
      <p className="mt-5 text-lg leading-relaxed">{product.description}</p>

      <fieldset className="mt-7">
        <legend className="font-extrabold text-navy">Weight and Packaging</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.packaging.map((o) => (
            <button key={o.id} type="button" onClick={() => setPackagingId(o.id)} aria-pressed={o.id === packagingId}
              className={`rounded-2xl border-2 px-4 py-3 text-left transition ${o.id === packagingId ? "border-emeraldbrand bg-emerald-50" : "border-slate-200 bg-white hover:border-emeraldbrand/50"}`}>
              <span className="flex items-center gap-1 font-extrabold text-navy">{o.id === packagingId && <Check size={15} className="text-emeraldbrand" />}{o.label}</span>
              <span className="text-sm font-bold text-deep">{naira(o.price)}</span>
              {o.originalPrice && <span className="ml-2 text-sm line-through text-slate-400">{naira(o.originalPrice)}</span>}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-wrap items-end gap-5">
        <div>
          <p className="font-extrabold text-navy" id="qty-label">Quantity</p>
          <div className="mt-2 flex items-center rounded-full border border-slate-200" role="group" aria-labelledby="qty-label">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))} className="iconbtn"><Minus size={17} /></button>
            <span className="min-w-10 text-center text-lg font-black text-navy" aria-live="polite">{quantity}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(Math.min(999, quantity + 1))} className="iconbtn"><Plus size={17} /></button>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-500">Price for {option.label}{option.stock != null ? ` · ${option.stock} in stock` : ""}</p>
          <p className="text-4xl font-black text-deep">{naira(option.price * quantity)}</p>
          {quantity > 1 && <p className="text-sm font-semibold text-slate-500">{quantity} x {naira(option.price)}</p>}
        </div>
      </div>

      <div className="mt-7 flex flex-wrap gap-3">
        <button disabled={!product.available || option.stock === 0} onClick={() => add(product, option.id, quantity)} className="btn-primary disabled:opacity-40">
          <ShoppingCart size={18} /> {product.available ? "Add to Cart" : "Currently Unavailable"}
        </button>
        <Link href="/cart" className="btn-outline">View Cart</Link>
        <a href={whatsappLink(`Hello Height Ventures, I want to order ${product.name} (${option.label}) x ${quantity}. Please confirm availability and current price.`)} className="btn-outline">
          <MessageCircle size={18} className="text-emeraldbrand" /> Ask on WhatsApp
        </a>
      </div>
      {notice ? <p className="mt-5 rounded-2xl bg-amber-50 px-4 py-3 font-semibold text-amber-900">{notice}</p> : <p className="mt-5 rounded-2xl bg-ice px-4 py-3 font-semibold text-navy">Height Ventures confirms availability and delivery fee on WhatsApp before your order is final.</p>}
    </div>
  );
}
