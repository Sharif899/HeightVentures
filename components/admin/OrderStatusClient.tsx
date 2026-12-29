"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ORDER_STATUSES, PAYMENT_STATUSES, statusLabel } from "@/lib/orders";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-semibold text-navy outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30";

export default function OrderStatusClient({
  orderId, orderStatus, paymentStatus, paymentMethod, stockDeducted,
}: {
  orderId: string; orderStatus: string; paymentStatus: string; paymentMethod: string; stockDeducted: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(orderStatus);
  const [payment, setPayment] = useState(paymentStatus);
  const [method, setMethod] = useState(paymentMethod);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setError("");
    setNotice("");
    const supabase = createClient();
    if (!supabase) return setError("Backend not configured yet.");
    if (status === "cancelled" && orderStatus !== "cancelled" &&
        !window.confirm(stockDeducted ? "Cancel this order? Deducted stock will be restored." : "Cancel this order?")) return;
    if (status !== orderStatus && ["confirmed", "processing"].includes(status) && !stockDeducted &&
        !window.confirm("Confirm this order? Stock will be deducted now.")) return;
    setBusy(true);
    if (status !== orderStatus) {
      const { error: err } = await supabase.rpc("update_order_status", { p_order_id: orderId, p_new_status: status });
      if (err) { setBusy(false); return setError(err.message); }
    }
    if (payment !== paymentStatus || method !== paymentMethod) {
      const { error: err } = await supabase.rpc("update_payment_status", {
        p_order_id: orderId, p_new_status: payment, p_payment_method: method,
      });
      if (err) { setBusy(false); return setError(err.message); }
    }
    setBusy(false);
    setNotice("Order updated. Status history recorded.");
    router.refresh();
  };

  return (
    <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h2 className="text-2xl font-black text-navy">Manage Order</h2>
      <p className="mt-2 font-semibold text-slate-500">
        Stock is deducted only when you confirm the order. Payment is recorded only when you mark it here.
      </p>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 font-semibold text-deep">{notice}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="order-status" className="font-extrabold text-navy">Order Status</label>
          <select id="order-status" value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} mt-1`}>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="payment-status" className="font-extrabold text-navy">Payment Status</label>
          <select id="payment-status" value={payment} onChange={(e) => setPayment(e.target.value)} className={`${inputCls} mt-1`}>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="payment-method" className="font-extrabold text-navy">Payment Method</label>
          <input id="payment-method" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Bank transfer, cash" className={`${inputCls} mt-1`} />
        </div>
      </div>
      <button onClick={save} disabled={busy} className="btn-primary mt-6 disabled:opacity-50">
        <Save size={17} /> {busy ? "Saving..." : "Save Order Update"}
      </button>
    </section>
  );
}
