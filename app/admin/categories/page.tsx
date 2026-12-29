import CategoriesClient from "@/components/admin/CategoriesClient";
import { getAdminContext } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminCategories() {
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const { data: categories } = await ctx.supabase.from("categories").select("*").order("display_order");
  return (
    <div>
      <p className="eyebrow">Catalogue</p>
      <h1 className="h2 mt-2">Categories</h1>
      <p className="mb-8 mt-2 text-lg">Organise the shop the way customers browse.</p>
      <CategoriesClient categories={categories ?? []} />
    </div>
  );
}
