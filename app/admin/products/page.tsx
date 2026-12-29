import Image from "next/image";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import ProductActions from "@/components/admin/ProductActions";
import { getAdminContext } from "@/lib/admin";
import { formatKobo } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminProducts() {
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const { data: products, error } = await ctx.supabase
    .from("products")
    .select("*, categories(name), product_variants(id, packaging_label, retail_price_kobo, stock_quantity, active)")
    .order("created_at", { ascending: false });
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="h2 mt-2">Products</h1>
          <p className="mt-2 text-lg">Add, edit, hide, feature and archive shop products.</p>
        </div>
        <Link href="/admin/products/new" className="btn-primary"><Plus size={18} /> Add Product</Link>
      </div>
      {error && <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error.message}</p>}
      {!products?.length ? (
        <div className="mt-8 rounded-[1.6rem] bg-white px-6 py-14 text-center shadow-soft">
          <h2 className="text-2xl font-black text-navy">No products yet</h2>
          <p className="mx-auto mt-2 max-w-md">Add your first verified product with real packaging, prices and stock. Nothing is invented for you.</p>
          <Link href="/admin/products/new" className="btn-primary mt-6"><Plus size={18} /> Add First Product</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {products.map((p: any) => {
            const variants = p.product_variants ?? [];
            const stock = variants.reduce((s: number, v: any) => s + v.stock_quantity, 0);
            const from = variants.length ? Math.min(...variants.map((v: any) => v.retail_price_kobo)) : null;
            return (
              <article key={p.id} className="flex flex-wrap items-center gap-4 rounded-[1.4rem] border border-slate-100 bg-white p-4 shadow-soft">
                <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-ice">
                  {p.image_url && <Image src={p.image_url} alt={p.name} fill sizes="80px" className="object-cover" unoptimized={p.image_url.startsWith("http")} />}
                </span>
                <span className="min-w-52 grow">
                  <strong className="block text-lg text-navy">{p.name}</strong>
                  <span className="text-sm font-semibold text-slate-500">
                    {p.categories?.name ?? "No category"} · /products/{p.slug}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-2 text-xs font-extrabold">
                    <span className={`badge ${p.archived_at ? "bg-red-600" : p.active ? "bg-emeraldbrand" : "bg-slate-500"}`}>
                      {p.archived_at ? "Archived" : p.active ? "Active" : "Hidden"}
                    </span>
                    {p.featured && <span className="badge bg-navy">Featured</span>}
                    <span className="badge bg-ice text-navy shadow-none">{variants.length} packaging · {stock} in stock</span>
                    {from != null && <span className="badge bg-ice text-deep shadow-none">From {formatKobo(from)}</span>}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/products/${p.id}/edit`} className="btn-outline px-4 py-2 text-sm"><Pencil size={15} /> Edit</Link>
                  <ProductActions id={p.id} name={p.name} active={p.active} featured={p.featured} archived={Boolean(p.archived_at)} />
                </span>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
