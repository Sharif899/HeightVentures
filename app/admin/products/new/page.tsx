import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { getAdminContext } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function NewProduct() {
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const { data: categories } = await ctx.supabase.from("categories").select("id, name").order("display_order");
  return (
    <div>
      <p className="eyebrow">Catalogue</p>
      <h1 className="h2 mt-2">Add Product</h1>
      <p className="mt-2 text-lg">Use verified packaging, prices and stock from the business.</p>
      {!categories?.length && (
        <p role="alert" className="mt-5 rounded-2xl bg-amber-50 px-4 py-3 font-semibold text-amber-900">
          No categories yet. <Link href="/admin/categories" className="underline">Add a category first</Link>, or run supabase/seed.sql.
        </p>
      )}
      <div className="mt-8">
        <ProductForm categories={categories ?? []} />
      </div>
    </div>
  );
}
