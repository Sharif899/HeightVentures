"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { products } from "@/data/demo";
import { addToCart, cartCount, cartSubtotal, parseCart, removeLine, serializeCart, setQuantity, CART_STORAGE_KEY } from "@/lib/cart";
import type { CartLine, Product } from "@/types";

type CartApi = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (product: Product, packagingId: string, quantity?: number) => void;
  updateQuantity: (productId: string, packagingId: string, quantity: number) => void;
  remove: (productId: string, packagingId: string) => void;
  clear: () => void;
  notify: (message: string) => void;
};
const CartContext = createContext<CartApi | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let catalogue = products;
      try {
        const res = await fetch("/api/catalogue", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.products)) catalogue = data.products;
        }
      } catch { /* offline: demonstration catalogue revalidation */ }
      if (cancelled) return;
      try { setLines(parseCart(window.localStorage.getItem(CART_STORAGE_KEY), catalogue)); } catch { setLines([]); }
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines)); } catch { /* storage unavailable */ }
  }, [lines, ready]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const api = useMemo<CartApi>(() => ({
    lines,
    count: cartCount(lines),
    subtotal: cartSubtotal(lines),
    ready,
    notify,
    add: (product, packagingId, quantity = 1) => {
      if (!product.available) { notify(`${product.name} is currently unavailable.`); return; }
      setLines((prev) => addToCart(prev, product, packagingId, quantity));
      const label = product.packaging.find((o) => o.id === packagingId)?.label ?? product.packaging[0].label;
      notify(`${product.name} (${label}) added to cart.`);
    },
    updateQuantity: (productId, packagingId, quantity) => {
      setLines((prev) => setQuantity(prev, productId, packagingId, quantity));
      notify(quantity <= 0 ? "Item removed from cart." : "Quantity updated.");
    },
    remove: (productId, packagingId) => { setLines((prev) => removeLine(prev, productId, packagingId)); notify("Item removed from cart."); },
    clear: () => { setLines([]); notify("Cart cleared."); },
  }), [lines, ready, notify]);

  return (
    <CartContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4">
        {toast && (
          <p className="reveal flex items-center gap-2 rounded-full bg-navy px-5 py-3 font-bold text-white shadow-soft">
            <CheckCircle2 size={19} className="text-emerald-300" /> {toast}
          </p>
        )}
      </div>
    </CartContext.Provider>
  );
}
