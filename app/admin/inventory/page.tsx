import InventoryClient from "@/components/admin/InventoryClient";
import { getAdminContext } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminInventory() {
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const { data: variants } = await ctx.supabase
    .from("product_variants")
    .select("id, packaging_label, sku, stock_quantity, low_stock_threshold, active, updated_at, products(name)")
    .order("stock_quantity", { ascending: true });
  const rows = (variants ?? []).map((v: any) => ({ ...v, product_name: v.products?.name ?? "Product" }));
  return (
    <div>
      <p className="eyebrow">Stock Control</p>
      <h1 className="h2 mt-2">Inventory</h1>
      <p className="mb-8 mt-2 text-lg">Lowest stock first. The shop reflects these quantities and availability.</p>
      <InventoryClient rows={rows} />
    </div>
  );
}
