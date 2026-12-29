import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm"; import { variantToDraft } from "@/lib/variant-draft";
import { getAdminContext } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getAdminContext();
  if (!ctx.configured || !ctx.isAdmin || !ctx.supabase) return null;
  const [{ data: product }, { data: categories }] = await Promise.all([
    ctx.supabase.from("products").select("*, product_variants(*, product_variant_wholesale(wholesale_price_kobo))").eq("id", id).maybeSingle(),
    ctx.supabase.from("categories").select("id, name").order("display_order"),
  ]);
  if (!product) notFound();
  return (
    <div>
      <p className="eyebrow">Catalogue</p>
      <h1 className="h2 mt-2">Edit {product.name}</h1>
      <p className="mt-2 text-lg">Changes apply to the live shop. Past orders keep their original prices.</p>
      <div className="mt-8">
        <ProductForm
          categories={categories ?? []}
          initial={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description ?? "",
            keywords: (product.keywords ?? []).join(", "),
            category_id: product.category_id,
            image_url: product.image_url ?? "",
            gallery_images: product.gallery_images ?? [],
            active: product.active,
            featured: product.featured,
            best_seller: product.best_seller,
            variants: (product.product_variants ?? []).map((v: any) => variantToDraft({ ...v, wholesale_price_kobo: v.product_variant_wholesale?.wholesale_price_kobo ?? null })),
          }}
        />
      </div>
    </div>
  );
}
