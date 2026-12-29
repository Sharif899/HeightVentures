import { categories as demoCategories, products as demoProducts } from "@/data/demo";
import { koboToNaira } from "@/lib/orders";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/types";

export type CatalogueSource = "supabase" | "demo" | "unavailable";
export type Catalogue = {
  source: CatalogueSource;
  categories: Category[];
  products: Product[];
  message: string;
};

const demoCatalogue = (): Catalogue => ({
  source: "demo",
  categories: demoCategories,
  products: demoProducts,
  message:
    "Backend not configured yet. Demonstration catalogue with illustrative prices. Height Ventures confirms availability and current price on WhatsApp.",
});

/**
 * Storefront catalogue. When Supabase is configured the shop reads real active
 * products and variants (RLS public read). When it is not configured the
 * clearly labelled demonstration catalogue is shown instead. When Supabase is
 * configured but unreachable, an honest unavailable state is returned and demo
 * prices are never presented as live inventory.
 */
export async function getCatalogue(): Promise<Catalogue> {
  if (!isSupabaseConfigured) return demoCatalogue();
  try {
    const supabase = await createClient();
    if (!supabase) return demoCatalogue();
    const [catRes, prodRes, varRes] = await Promise.all([
      supabase.from("categories").select("*").eq("active", true).order("display_order"),
      supabase.from("products").select("*").eq("active", true).is("archived_at", null).order("created_at", { ascending: false }),
      supabase.from("product_variants").select("*").eq("active", true),
    ]);
    if (catRes.error || prodRes.error || varRes.error) throw catRes.error ?? prodRes.error ?? varRes.error;
    const categories: Category[] = (catRes.data ?? []).map((c: any) => ({
      slug: c.slug,
      name: c.name,
      description: c.description ?? "",
      image: c.image || "/images/hero.webp",
      alt: c.name,
    }));
    const catById = new Map((catRes.data ?? []).map((c: any) => [c.id, c]));
    const variantsByProduct = new Map<string, any[]>();
    for (const v of varRes.data ?? []) {
      const list = variantsByProduct.get(v.product_id) ?? [];
      list.push(v);
      variantsByProduct.set(v.product_id, list);
    }
    const products: Product[] = (prodRes.data ?? [])
      .map((p: any) => {
        const variants = (variantsByProduct.get(p.id) ?? []).sort(
          (a, b) => a.retail_price_kobo - b.retail_price_kobo,
        );
        const category = catById.get(p.category_id);
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          category: category?.name ?? "Frozen Foods",
          categorySlug: category?.slug ?? "other",
          description: p.description ?? "",
          keywords: p.keywords ?? [],
          image: p.image_url || "/images/hero.webp",
          gallery: p.gallery_images ?? [],
          alt: p.name,
          available: variants.some((v) => v.stock_quantity > 0),
          featured: Boolean(p.featured),
          bestSeller: Boolean(p.best_seller),
          createdAt: (p.created_at ?? "").slice(0, 10),
          packaging: variants.map((v) => ({
            id: v.id,
            label: v.packaging_label,
            price: koboToNaira(v.retail_price_kobo),
            originalPrice: v.original_price_kobo != null ? koboToNaira(v.original_price_kobo) : undefined,
            stock: v.stock_quantity,
          })),
        } satisfies Product;
      })
      .filter((p) => p.packaging.length > 0);
    return { source: "supabase", categories, products, message: "" };
  } catch {
    return {
      source: "unavailable",
      categories: [],
      products: [],
      message: "Our live catalogue is temporarily unavailable. Please order on WhatsApp and we will confirm availability and prices.",
    };
  }
}
