"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Row = {
  id: string; packaging_label: string; sku: string | null; stock_quantity: number;
  low_stock_threshold: number; active: boolean; updated_at: string; product_name: string;
};

export default function InventoryClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, { qty: string; reason: string }>>({});
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const draft = (r: Row) => drafts[r.id] ?? { qty: String(r.stock_quantity), reason: "" };
  const setDraft = (r: Row, patch: Partial<{ qty: string; reason: string }>) =>
    setDrafts((d) => ({ ...d, [r.id]: { ...draft(r), ...patch } }));

  const save = async (r: Row) => {
    setError("");
    const qty = Number(draft(r).qty);
    if (!Number.isInteger(qty) || qty < 0) {
      setError(`Stock for ${r.product_name} (${r.packaging_label}) must be zero or more.`);
      return;
    }
    const supabase = createClient();
    if (!supabase) return setError("Backend not configured yet.");
    setBusyId(r.id);
    const { error: err } = await supabase.rpc("adjust_stock", {
      p_variant_id: r.id,
      p_new_quantity: qty,
      p_reason: draft(r).reason || "Manual stock adjustment",
    });
    setBusyId("");
    if (err) return setError(err.message);
    router.refresh();
  };
  const toggle = async (r: Row) => {
    const supabase = createClient();
    if (!supabase) return;
    setBusyId(r.id);
    const { error: err } = await supabase.from("product_variants").update({ active: !r.active }).eq("id", r.id);
    setBusyId("");
    if (err) setError(err.message);
    router.refresh();
  };

  if (rows.length === 0) {
    return <p className="rounded-[1.6rem] bg-white px-6 py-12 text-center font-semibold shadow-soft">No packaging options yet. Add products first, then manage their stock here.</p>;
  }
  return (
    <div>
      {error && <p role="alert" className="mb-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      <div className="grid gap-3">
        {rows.map((r) => {
          const state = r.stock_quantity === 0 ? ["Out of stock", "bg-red-600"] : r.stock_quantity <= r.low_stock_threshold ? ["Low stock", "bg-amber-500"] : ["In stock", "bg-emeraldbrand"];
          return (
            <article key={r.id} className="rounded-[1.4rem] border border-slate-100 bg-white p-4 shadow-soft">
              <div className="flex flex-wrap items-center gap-3">
                <span className="min-w-52 grow">
                  <strong className="block text-lg text-navy">{r.product_name} ({r.packaging_label})</strong>
                  <span className="text-sm font-semibold text-slate-500">
                    {r.sku ? `SKU ${r.sku} · ` : ""}Alert at {r.low_stock_threshold} · Updated {new Date(r.updated_at).toLocaleString("en-NG")}
                  </span>
                </span>
                <span className={`badge ${state[1]}`}>{state[0]}: {r.stock_quantity}</span>
                <button disabled={busyId === r.id} onClick={() => toggle(r)} className="btn-outline px-4 py-2 text-sm disabled:opacity-50">
                  {r.active ? "Mark Unavailable" : "Reactivate"}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor={`qty-${r.id}`} className="text-sm font-extrabold text-navy">Set Stock Quantity</label>
                  <span className="mt-1 flex items-center rounded-full border border-slate-200">
                    <button type="button" aria-label="Reduce stock by one" className="iconbtn"
                      onClick={() => setDraft(r, { qty: String(Math.max(0, Number(draft(r).qty || 0) - 1)) })}><Minus size={16} /></button>
                    <input id={`qty-${r.id}`} type="number" min="0" value={draft(r).qty}
                      onChange={(e) => setDraft(r, { qty: e.target.value })}
                      className="w-20 text-center text-lg font-black text-navy outline-none" />
                    <button type="button" aria-label="Increase stock by one" className="iconbtn"
                      onClick={() => setDraft(r, { qty: String(Number(draft(r).qty || 0) + 1) })}><Plus size={16} /></button>
                  </span>
                </div>
                <div className="min-w-52 grow">
                  <label htmlFor={`reason-${r.id}`} className="text-sm font-extrabold text-navy">Reason</label>
                  <input id={`reason-${r.id}`} value={draft(r).reason} placeholder="New delivery, stock count, spoilage"
                    onChange={(e) => setDraft(r, { reason: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-semibold text-navy outline-none focus:border-emeraldbrand" />
                </div>
                <button disabled={busyId === r.id} onClick={() => save(r)} className="btn-primary px-5 py-2.5 disabled:opacity-50">
                  <Save size={16} /> {busyId === r.id ? "Saving..." : "Save Stock"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="mt-5 font-semibold text-slate-500">Every stock change is recorded with previous quantity, new quantity, reason, admin and time.</p>
    </div>
  );
}
