"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Save, Power } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-semibold text-navy outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30";
const slugify = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
type Category = { id: string; name: string; slug: string; description: string; image: string; active: boolean; display_order: number };

export default function CategoriesClient({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ id: "", name: "", slug: "", description: "", image: "", display_order: "0", active: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.name.trim().length < 2) return setError("Enter the category name.");
    const supabase = createClient();
    if (!supabase) return setError("Backend not configured yet.");
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      slug: slugify(form.slug || form.name),
      description: form.description.trim(),
      image: form.image.trim(),
      display_order: Number(form.display_order) || 0,
      active: form.active,
    };
    const result = form.id
      ? await supabase.from("categories").update(payload).eq("id", form.id)
      : await supabase.from("categories").insert(payload);
    setBusy(false);
    if (result.error) return setError(result.error.message);
    setForm({ id: "", name: "", slug: "", description: "", image: "", display_order: "0", active: true });
    router.refresh();
  };
  const toggleActive = async (c: Category) => {
    if (c.active && !window.confirm(`Deactivate category ${c.name}? It will be hidden from the shop but kept safely.`)) return;
    const supabase = createClient();
    if (!supabase) return;
    const { error: err } = await supabase.from("categories").update({ active: !c.active }).eq("id", c.id);
    if (err) setError(err.message);
    router.refresh();
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={submit} className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
        <h2 className="text-2xl font-black text-navy">{form.id ? "Edit Category" : "Add Category"}</h2>
        {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
        <div className="mt-5 grid gap-4">
          <div><label htmlFor="c-name" className="font-extrabold text-navy">Name</label>
            <input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.id ? form.slug : slugify(e.target.value) })} className={`${inputCls} mt-1`} /></div>
          <div><label htmlFor="c-slug" className="font-extrabold text-navy">Slug</label>
            <input id="c-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} className={`${inputCls} mt-1`} /></div>
          <div><label htmlFor="c-desc" className="font-extrabold text-navy">Description</label>
            <textarea id="c-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${inputCls} mt-1`} /></div>
          <div><label htmlFor="c-image" className="font-extrabold text-navy">Image Path or URL</label>
            <input id="c-image" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className={`${inputCls} mt-1`} /></div>
          <div><label htmlFor="c-order" className="font-extrabold text-navy">Display Order</label>
            <input id="c-order" type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: e.target.value })} className={`${inputCls} mt-1`} /></div>
          <label className="flex items-center gap-2 font-bold text-navy">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-5 w-5 accent-emerald-600" /> Active in shop
          </label>
        </div>
        <button type="submit" disabled={busy} className="btn-primary mt-6 w-full justify-center disabled:opacity-50">
          {form.id ? <Save size={17} /> : <Plus size={17} />} {busy ? "Saving..." : form.id ? "Save Category" : "Add Category"}
        </button>
        {form.id && (
          <button type="button" onClick={() => setForm({ id: "", name: "", slug: "", description: "", image: "", display_order: "0", active: true })}
            className="mt-3 w-full text-center font-bold text-deep hover:underline">Cancel editing</button>
        )}
      </form>
      <div className="grid gap-3">
        {categories.length === 0 ? (
          <p className="rounded-[1.6rem] bg-white px-6 py-12 text-center font-semibold shadow-soft">No categories yet. Add one, or run supabase/seed.sql for the standard frozen food categories.</p>
        ) : categories.map((c) => (
          <article key={c.id} className="flex flex-wrap items-center gap-3 rounded-[1.4rem] border border-slate-100 bg-white p-4 shadow-soft">
            <span className="min-w-48 grow">
              <strong className="block text-lg text-navy">{c.name}</strong>
              <span className="text-sm font-semibold text-slate-500">/{c.slug} · order {c.display_order} · {c.active ? "Active" : "Hidden"}</span>
              {c.description && <span className="block text-sm">{c.description}</span>}
            </span>
            <button onClick={() => setForm({ id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", image: c.image ?? "", display_order: String(c.display_order), active: c.active })}
              className="btn-outline px-4 py-2 text-sm"><Pencil size={15} /> Edit</button>
            <button onClick={() => toggleActive(c)} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100"><Power className="h-4 w-4" /> {c.active ? "Deactivate" : "Reactivate"}</button>
          </article>
        ))}
      </div>
    </div>
  );
}
