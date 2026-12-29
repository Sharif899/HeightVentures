import Link from "next/link";
import { AlertTriangle, Boxes, CheckCircle2, Clock3, Package, PackageX, ReceiptText, Settings2 } from "lucide-react";
import { getAdminContext } from "@/lib/admin";
import { formatKobo, statusLabel } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const supabase = ctx.supabase;
  const [productsRes, variantsRes, ordersRes] = await Promise.all([
    supabase.from("products").select("id, active, archived_at"),
    supabase.from("product_variants").select("id, packaging_label, stock_quantity, low_stock_threshold, active, products(name)"),
    supabase.from("orders").select("id, order_number, customer_name, subtotal_kobo, order_status, payment_status, created_at").order("created_at", { ascending: false }).limit(200),
  ]);
  const products = productsRes.data ?? [];
  const variants = variantsRes.data ?? [];
  const orders = ordersRes.data ?? [];
  const lowStock = variants.filter((v: any) => v.active && v.stock_quantity > 0 && v.stock_quantity <= v.low_stock_threshold);
  const outOfStock = variants.filter((v: any) => v.active && v.stock_quantity === 0);
  const stats: [string, number, any][] = [
    ["Total Products", products.length, Package],
    ["Active Products", products.filter((p: any) => p.active && !p.archived_at).length, CheckCircle2],
    ["Out of Stock Variants", outOfStock.length, PackageX],
    ["Low Stock Variants", lowStock.length, AlertTriangle],
    ["Total Orders", orders.length, ReceiptText],
    ["Awaiting Confirmation", orders.filter((o: any) => o.order_status === "awaiting_confirmation").length, Clock3],
    ["Being Processed", orders.filter((o: any) => ["confirmed", "processing", "ready_for_dispatch", "out_for_delivery"].includes(o.order_status)).length, Settings2],
    ["Completed Orders", orders.filter((o: any) => o.order_status === "completed").length, Boxes],
  ];
  return (
    <div>
      <p className="eyebrow">Height Ventures Admin</p>
      <h1 className="h2 mt-2">Dashboard</h1>
      <p className="mt-2 text-lg">Real products, stock and orders from your Supabase database.</p>
      {(productsRes.error || variantsRes.error || ordersRes.error) && (
        <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">
          Some dashboard data could not load. Check that the Phase 3 migration has run in Supabase.
        </p>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value, Icon]) => (
          <article key={label} className="rounded-[1.4rem] border border-slate-100 bg-white p-5 shadow-soft">
            <Icon className="text-emeraldbrand" size={26} />
            <p className="mt-3 text-4xl font-black text-navy">{value}</p>
            <p className="font-bold text-slate-500">{label}</p>
          </article>
        ))}
      </div>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-2">
        <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-black text-navy">Recent Orders</h2>
            <Link href="/admin/orders" className="font-bold text-deep hover:underline">View all</Link>
          </div>
          {orders.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-ice px-4 py-8 text-center font-semibold">No orders yet. New WhatsApp checkout orders will appear here.</p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {orders.slice(0, 6).map((o: any) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mist px-4 py-3 font-semibold hover:bg-ice">
                    <span><strong className="text-navy">{o.order_number}</strong><br /><span className="text-sm text-slate-500">{o.customer_name} · {new Date(o.created_at).toLocaleString("en-NG")}</span></span>
                    <span className="text-right"><strong className="text-deep">{formatKobo(o.subtotal_kobo)}</strong><br /><span className="text-sm">{statusLabel(o.order_status)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-black text-navy">Low Stock Alerts</h2>
            <Link href="/admin/inventory" className="font-bold text-deep hover:underline">Inventory</Link>
          </div>
          {lowStock.length === 0 && outOfStock.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-ice px-4 py-8 text-center font-semibold">No low stock alerts. Stock levels look healthy.</p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {[...outOfStock, ...lowStock].slice(0, 8).map((v: any) => (
                <li key={v.id} className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3 font-semibold text-amber-900">
                  <span>{v.products?.name ?? "Product"} ({v.packaging_label})</span>
                  <strong>{v.stock_quantity === 0 ? "Out of stock" : `${v.stock_quantity} left`}</strong>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/admin/products/new" className="btn-primary">Add Product</Link>
            <Link href="/admin/orders" className="btn-outline">Manage Orders</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
