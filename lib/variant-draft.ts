import { koboToNaira } from "@/lib/orders";
import type { VariantDraft } from "@/components/admin/ProductForm";

export function variantToDraft(v: any): VariantDraft {
  return {
    id: v.id,
    packaging_label: v.packaging_label,
    retail_price: String(koboToNaira(v.retail_price_kobo)),
    wholesale_price: v.wholesale_price_kobo ? String(koboToNaira(v.wholesale_price_kobo)) : "",
    original_price: v.original_price_kobo ? String(koboToNaira(v.original_price_kobo)) : "",
    stock_quantity: String(v.stock_quantity),
    low_stock_threshold: String(v.low_stock_threshold),
    active: v.active,
    wholesale: (v.product_variant_wholesale ?? []).map((tier: any) => ({
      id: tier.id,
      min_quantity: String(tier.min_quantity),
      wholesale_price: String(koboToNaira(tier.wholesale_price_kobo)),
    })),
  };
}
