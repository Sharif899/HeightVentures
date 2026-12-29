"use client";
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Plus, Save, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { koboToNaira, nairaToKobo } from "@/lib/orders";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-semibold text-navy outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30";
const slugify = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export type VariantDraft = {
  id?: string;
  packaging_label: string;
  retail_price: string;
  wholesale_price: string;
  original_price: string;
  stock_quantity: string;
  low_stock_threshold: string;
  sku: string;
  active: boolean;
};
export type ProductDraft = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  keywords: string;
  category_id: string;
  image_url: string;
  gallery_images: string[];
  active: boolean;
  featured: boolean;
  best_seller: boolean;
  variants: VariantDraft[];
};
const emptyVariant = (): VariantDraft => ({
  packaging_label: "1kg", retail_price: "", wholesale_price: "", original_price: "",
  stock_quantity: "0", low_stock_threshold: "5", sku: "", active: true,
});

export default function ProductForm({
  categories,
  initial,
}: {
  categories: { id: string; name: string }[];
  initial?: ProductDraft;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<ProductDraft>(
    initial ?? {
      name: "", slug: "", description: "", keywords: "", category_id: categories[0]?.id ?? "",
      image_url: "", gallery_images: [], active: true, featured: false, best_seller: false,
      variants: [emptyVariant()],
    },
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const setVariant = (i: number, patch: Partial<VariantDraft>) =>
    setDraft((d) => ({ ...d, variants: d.variants.map((v, idx) => (idx === i ? { ...v, ...patch } : v)) }));

  const upload = async (file: File, target: "main" | "gallery") => {
    setError("");
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Product images must be JPEG, PNG, WebP or AVIF.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Product image is too large. Maximum size is 5 MB.");
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError("Backend not configured yet.");
      return;
    }
    setUploading(target);
    const ext = file.name.split(".").pop()?.toLowerCase() || "webp";
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("product-images").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    setUploading("");
    if (uploadError) {
      setError(`Image upload failed: ${uploadError.message}`);
      return;
    }
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    if (target === "main") set("image_url", data.publicUrl);
    else setDraft((d) => ({ ...d, gallery_images: [...d.gallery_images, data.publicUrl] }));
    if (draft.id) { const patch = target === "main" ? { image_url: data.publicUrl } : { gallery_images: [...draft.gallery_images, data.publicUrl] }; const { error: persistError } = await supabase.from("products").update(patch).eq("id", draft.id); setUploading(""); if (persistError) { setError(`Image uploaded to storage but could not be attached to this product (${persistError.message}). Click Save Product to retry attaching it.`); return; } setNotice("Image uploaded and attached to this product."); } else { setUploading(""); setNotice("Image uploaded. Save the product to attach this image."); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    const slug = slugify(draft.slug || draft.name);
    if (draft.name.trim().length < 2) return setError("Enter the product name.");
    if (!slug) return setError("Enter a valid product slug.");
    if (!draft.category_id) return setError("Choose a category. Add one first if none exists.");
    if (draft.variants.length === 0) return setError("Add at least one packaging option.");
    for (const v of draft.variants) {
      if (!v.packaging_label.trim()) return setError("Every packaging option needs a label such as 1kg.");
      if (!(Number(v.retail_price) >= 0) || v.retail_price === "") return setError(`Enter the retail price for ${v.packaging_label}.`);
      if (!Number.isInteger(Number(v.stock_quantity)) || Number(v.stock_quantity) < 0)
        return setError(`Stock for ${v.packaging_label} must be zero or more.`);
    }
    const supabase = createClient();
    if (!supabase) return setError("Backend not configured yet.");
    setBusy(true);
    const payload = {
      name: draft.name.trim(),
      slug,
      description: draft.description.trim(),
      keywords: draft.keywords.split(",").map((k) => k.trim()).filter(Boolean),
      category_id: draft.category_id,
      image_url: draft.image_url.trim(),
      gallery_images: draft.gallery_images,
      active: draft.active,
      featured: draft.featured,
      best_seller: draft.best_seller,
      archived_at: null,
    };
    let productId = draft.id;
    if (productId) {
      const { error: err } = await supabase.from("products").update(payload).eq("id", productId);
      if (err) { setBusy(false); return setError(err.message); }
    } else {
      const { data, error: err } = await supabase.from("products").insert(payload).select("id").single();
      if (err) { setBusy(false); return setError(err.message); }
      productId = data.id;
    }
    // Upsert variants, remove variants deleted in the form.
    const keptIds = draft.variants.map((v) => v.id).filter(Boolean) as string[];
    if (draft.id) {
      const { data: existing } = await supabase.from("product_variants").select("id").eq("product_id", productId);
      const removed = (existing ?? []).map((v: any) => v.id).filter((id: string) => !keptIds.includes(id));
      if (removed.length) {
        // Deactivate rather than delete so order history keeps its variant link.
        await supabase.from("product_variants").update({ active: false }).in("id", removed);
      }
    }
    for (const v of draft.variants) {
      const row = {
        product_id: productId,
        packaging_label: v.packaging_label.trim(),
        retail_price_kobo: nairaToKobo(Number(v.retail_price)),
        original_price_kobo: v.original_price === "" ? null : nairaToKobo(Number(v.original_price)),
        stock_quantity: Number(v.stock_quantity),
        low_stock_threshold: Math.max(0, Number(v.low_stock_threshold) || 0),
        sku: (v.sku || "").trim() || null,
        active: v.active,
      };
      let variantId = v.id;
      if (variantId) {
        const { error: err } = await supabase.from("product_variants").update(row).eq("id", variantId);
        if (err) { setBusy(false); return setError(err.message); }
      } else {
        const { data, error: err } = await supabase.from("product_variants").insert(row).select("id").single();
        if (err) { setBusy(false); return setError(err.message); }
        variantId = data.id;
      }
      // Wholesale price is admin only data in its own RLS protected table.
      if (v.wholesale_price === "") {
        await supabase.from("product_variant_wholesale").delete().eq("variant_id", variantId);
      } else {
        const { error: err } = await supabase.from("product_variant_wholesale").upsert({
          variant_id: variantId, wholesale_price_kobo: nairaToKobo(Number(v.wholesale_price)),
        });
        if (err) { setBusy(false); return setError(err.message); }
      }
    }
    setBusy(false);
    router.push("/admin/products");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="grid gap-6">
      {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 font-semibold text-deep">{notice}</p>}
      <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
        <h2 className="text-2xl font-black text-navy">Product Details</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="p-name" className="font-extrabold text-navy">Product Name</label>
            <input id="p-name" value={draft.name} onChange={(e) => { set("name", e.target.value); if (!draft.id) set("slug", slugify(e.target.value)); }} className={`${inputCls} mt-1`} />
          </div>
          <div>
            <label htmlFor="p-slug" className="font-extrabold text-navy">Slug</label>
            <input id="p-slug" value={draft.slug} onChange={(e) => set("slug", slugify(e.target.value))} className={`${inputCls} mt-1`} />
          </div>
          <div>
            <label htmlFor="p-category" className="font-extrabold text-navy">Category</label>
            <select id="p-category" value={draft.category_id} onChange={(e) => set("category_id", e.target.value)} className={`${inputCls} mt-1`}>
              <option value="">Choose category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="p-keywords" className="font-extrabold text-navy">Search Keywords</label>
            <input id="p-keywords" value={draft.keywords} onChange={(e) => set("keywords", e.target.value)} className={`${inputCls} mt-1`} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="p-desc" className="font-extrabold text-navy">Description</label>
            <textarea id="p-desc" rows={4} value={draft.description} onChange={(e) => set("description", e.target.value)} className={`${inputCls} mt-1`} />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-5 font-bold text-navy">
          {([["active", "Active in shop"], ["featured", "Featured"], ["best_seller", "Best Seller"]] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input type="checkbox" checked={draft[key]} onChange={(e) => set(key, e.target.checked)} className="h-5 w-5 accent-emerald-600" /> {label}
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
        <h2 className="text-2xl font-black text-navy">Product Images</h2>
        <div className="mt-5 grid items-start gap-5 sm:grid-cols-[220px_1fr]">
          <div className="relative h-44 overflow-hidden rounded-2xl bg-ice">
            {draft.image_url ? (
              <Image src={draft.image_url} alt="Product preview" fill sizes="220px" className="object-cover" unoptimized={draft.image_url.startsWith("http")} />
            ) : (
              <p className="grid h-full place-items-center px-4 text-center font-semibold text-slate-500">No image yet</p>
            )}
          </div>
          <div className="grid gap-4">
            <div>
              <label htmlFor="p-image" className="font-extrabold text-navy">Main Image URL</label>
              <input id="p-image" value={draft.image_url} onChange={(e) => set("image_url", e.target.value)} className={`${inputCls} mt-1`} />
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="btn-outline cursor-pointer">
                <ImagePlus size={17} /> {uploading === "main" ? "Uploading..." : "Upload Main Image"}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only"
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "main")} />
              </label>
              <label className="btn-outline cursor-pointer">
                <ImagePlus size={17} /> {uploading === "gallery" ? "Uploading..." : "Add Gallery Image"}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only"
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "gallery")} />
              </label>
            </div>
            <p className="text-sm font-semibold text-slate-500">JPEG, PNG, WebP or AVIF. Maximum 5 MB. Images are saved securely to your shop.</p>
            {draft.gallery_images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {draft.gallery_images.map((src, i) => (
                  <span key={src + i} className="relative h-20 w-20 overflow-hidden rounded-xl bg-ice">
                    <Image src={src} alt={`Gallery image ${i + 1}`} fill sizes="80px" className="object-cover" unoptimized={src.startsWith("http")} />
                    <button type="button" aria-label={`Remove gallery image ${i + 1}`}
                      onClick={() => set("gallery_images", draft.gallery_images.filter((_, idx) => idx !== i))}
                      className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white text-red-600 shadow"><Trash2 size={13} /></button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-[1.6rem] border border-slate-100 bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-black text-navy">Packaging, Prices and Stock</h2>
          <button type="button" onClick={() => set("variants", [...draft.variants, emptyVariant()])} className="btn-outline"><Plus size={16} /> Add Packaging</button>
        </div>
        <div className="mt-5 grid gap-4">
          {draft.variants.map((v, i) => (
            <fieldset key={v.id ?? `new-${i}`} className="rounded-2xl bg-mist p-4">
              <legend className="px-1 font-extrabold text-navy">Option {i + 1}: {v.packaging_label || "Packaging"}</legend>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {([
                  ["packaging_label", "Packaging Label", "1kg"],
                  ["retail_price", "Retail Price ₦", "4800"],
                  ["wholesale_price", "Wholesale Price ₦", "Optional"],
                  ["original_price", "Original Price ₦", "Optional"],
                  ["stock_quantity", "Stock Quantity", "0"],
                  ["low_stock_threshold", "Low Stock Alert At", "5"],
                  ["sku", "SKU", "Optional"],
                ] as const).map(([key, label, ph]) => (
                  <div key={key}>
                    <label htmlFor={`v-${i}-${key}`} className="text-sm font-extrabold text-navy">{label}</label>
                    <input id={`v-${i}-${key}`} value={v[key]}
                      inputMode={key.includes("price") || key.includes("stock") || key.includes("threshold") ? "numeric" : undefined}
                      onChange={(e) => setVariant(i, { [key]: e.target.value })} className={`${inputCls} mt-1`} />
                  </div>
                ))}
                <div className="flex items-end gap-4 pb-1">
                  <label className="flex items-center gap-2 font-bold text-navy">
                    <input type="checkbox" checked={v.active} onChange={(e) => setVariant(i, { active: e.target.checked })} className="h-5 w-5 accent-emerald-600" /> Available
                  </label>
                  {draft.variants.length > 1 && (
                    <button type="button" onClick={() => set("variants", draft.variants.filter((_, idx) => idx !== i))}
                      className="flex items-center gap-1 font-bold text-red-600 hover:underline"><Trash2 size={15} /> Remove</button>
                  )}
                </div>
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || Boolean(uploading)} className="btn-primary text-lg disabled:opacity-50">
          <Save size={19} /> {busy ? "Saving..." : draft.id ? "Save Product" : "Create Product"}
        </button>
        <button type="button" onClick={() => router.push("/admin/products")} className="btn-outline">Cancel</button>
      </div>
    </form>
  );
}

export const variantToDraft = (v: any): VariantDraft => ({
  id: v.id,
  packaging_label: v.packaging_label,
  retail_price: String(koboToNaira(v.retail_price_kobo)),
  wholesale_price: v.wholesale_price_kobo != null ? String(koboToNaira(v.wholesale_price_kobo)) : "",
  original_price: v.original_price_kobo != null ? String(koboToNaira(v.original_price_kobo)) : "",
  stock_quantity: String(v.stock_quantity),
  low_stock_threshold: String(v.low_stock_threshold),
  sku: v.sku ?? "",
  active: v.active,
});
