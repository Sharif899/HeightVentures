import Link from "next/link";
import { getAdminContext } from "@/lib/admin";
import { formatKobo, statusLabel } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  let query = ctx.supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("order_status", status);
  const { data: orders, error } = await query;
  const filters = ["", "awaiting_confirmation", "confirmed", "processing", "ready_for_dispatch", "out_for_delivery", "completed", "cancelled"];
  return (
    <div>
      <p className="eyebrow">Customer Orders</p>
      <h1 className="h2 mt-2">Orders</h1>
      <p className="mt-2 text-lg">WhatsApp checkout orders awaiting your confirmation. Opening WhatsApp never confirms or pays an order.</p>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
        {filters.map((f) => (
          <Link key={f || "all"} href={f ? `/admin/orders?status=${f}` : "/admin/orders"}
            className={`rounded-full px-4 py-2 font-bold transition ${(status ?? "") === f ? "bg-emeraldbrand text-white" : "bg-white text-navy shadow-soft hover:bg-ice"}`}>
            {f ? statusLabel(f) : "All Orders"}
          </Link>
        ))}
      </div>
      {error && <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error.message}</p>}
      {!orders?.length ? (
        <p className="mt-8 rounded-[1.6rem] bg-white px-6 py-14 text-center font-semibold shadow-soft">No orders in this view yet.</p>
      ) : (
        <div className="mt-8 grid gap-3">
          {orders.map((o: any) => (
            <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-3 rounded-[1.4rem] border border-slate-100 bg-white p-4 font-semibold shadow-soft hover:bg-ice">
              <span className="min-w-52 grow">
                <strong className="block text-lg text-navy">{o.order_number}</strong>
                <span className="text-sm text-slate-500">{o.customer_name} · {o.customer_phone} · {o.delivery_area}</span>
                <span className="block text-sm text-slate-500">{new Date(o.created_at).toLocaleString("en-NG")}</span>
              </span>
              <span className="badge bg-navy">{statusLabel(o.order_status)}</span>
              <span className={`badge ${o.payment_status === "paid" ? "bg-emeraldbrand" : "bg-amber-500"}`}>{statusLabel(o.payment_status)}</span>
              <strong className="text-lg text-deep">{formatKobo(o.subtotal_kobo)}</strong>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
