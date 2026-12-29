import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import OrderStatusClient from "@/components/admin/OrderStatusClient";
import { getAdminContext } from "@/lib/admin";
import { formatKobo, statusLabel } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const [{ data: order }, { data: items }, { data: history }] = await Promise.all([
    ctx.supabase.from("orders").select("*").eq("id", id).maybeSingle(),
    ctx.supabase.from("order_items").select("*").eq("order_id", id).order("created_at"),
    ctx.supabase.from("order_status_history").select("*").eq("order_id", id).order("created_at"),
  ]);
  if (!order) notFound();
  const phoneDigits = String(order.customer_phone).replace(/\D/g, "");
  const customerWhatsapp = phoneDigits.length >= 10
    ? `https://wa.me/${phoneDigits.startsWith("0") ? "234" + phoneDigits.slice(1) : phoneDigits}?text=${encodeURIComponent(`Hello ${order.customer_name}, this is Height Ventures about your order ${order.order_number}.`)}`
    : null;
  return (
    <div>
      <Link href="/admin/orders" className="inline-flex items-center gap-2 font-bold text-deep hover:underline"><ArrowLeft size={16} /> All Orders</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Order Detail</p>
          <h1 className="h2 mt-2">{order.order_number}</h1>
          <p className="mt-2 text-lg">{new Date(order.created_at).toLocaleString("en-NG")} · {statusLabel(order.order_status)} · {statusLabel(order.payment_status)}</p>
        </div>
        {customerWhatsapp && (
          <a href={customerWhatsapp} target="_blank" rel="noreferrer" className="btn-primary"><MessageCircle size={18} /> WhatsApp Customer</a>
        )}
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
          <h2 className="text-2xl font-black text-navy">Customer and Delivery</h2>
          <dl className="mt-5 grid gap-3 font-semibold">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Name</dt><dd className="text-right text-navy">{order.customer_name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Phone</dt><dd className="text-right text-navy">{order.customer_phone}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Address</dt><dd className="text-right text-navy">{order.delivery_address}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Area</dt><dd className="text-right text-navy">{order.delivery_area}</dd></div>
            {order.additional_instructions && (
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Instructions</dt><dd className="text-right text-navy">{order.additional_instructions}</dd></div>
            )}
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Stock deducted</dt><dd className="text-right text-navy">{order.stock_deducted_at ? new Date(order.stock_deducted_at).toLocaleString("en-NG") : "Not yet"}</dd></div>
          </dl>
          <h3 className="mt-7 text-xl font-black text-navy">Items</h3>
          <ul className="mt-3 grid gap-3">
            {(items ?? []).map((item: any) => (
              <li key={item.id} className="flex justify-between gap-3 rounded-2xl bg-mist px-4 py-3 font-semibold">
                <span>{item.product_name_snapshot} ({item.packaging_snapshot})<br />
                  <span className="text-sm text-slate-500">{item.quantity} x {formatKobo(item.unit_price_kobo_snapshot)}</span></span>
                <strong className="text-deep">{formatKobo(item.line_total_kobo)}</strong>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid gap-2 border-t border-slate-100 pt-4 font-semibold">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-black text-navy">{formatKobo(order.subtotal_kobo)}</dd></div>
            <div className="flex justify-between"><dt>Delivery fee</dt><dd>{order.delivery_fee_kobo != null ? formatKobo(order.delivery_fee_kobo) : "To be confirmed"}</dd></div>
            <div className="flex justify-between"><dt>Grand total</dt><dd>{order.total_kobo != null ? formatKobo(order.total_kobo) : "To be confirmed"}</dd></div>
          </dl>
        </section>

        <div className="grid gap-8">
          <OrderStatusClient
            orderId={order.id}
            orderStatus={order.order_status}
            paymentStatus={order.payment_status}
            paymentMethod={order.payment_method ?? ""}
            stockDeducted={Boolean(order.stock_deducted_at)}
          />
          <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
            <h2 className="text-2xl font-black text-navy">Status History</h2>
            {!history?.length ? (
              <p className="mt-4 font-semibold text-slate-500">No history recorded yet.</p>
            ) : (
              <ol className="mt-4 grid gap-3">
                {history.map((h: any) => (
                  <li key={h.id} className="rounded-2xl bg-mist px-4 py-3 font-semibold">
                    <strong className="text-navy">{h.field === "order_status" ? "Order" : "Payment"}: {h.previous_value ? `${statusLabel(h.previous_value)} to ` : ""}{statusLabel(h.new_value)}</strong>
                    <span className="block text-sm text-slate-500">{new Date(h.created_at).toLocaleString("en-NG")}{h.note ? ` · ${h.note}` : ""}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
