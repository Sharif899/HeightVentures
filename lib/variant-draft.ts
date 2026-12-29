import { koboToNaira } from "@/lib/orders";
import type { VariantDraft } from "@/components/admin/ProductForm";

export const variantToDraft = (variant: any): VariantDraft => ({
  id: variant.id,
  name: variant.name || "",
  packaging_label: variant.packaging_label || "",
  packaging_size: variant.packaging_size || "",
  packaging_unit: variant.packaging_unit || "kg",
  retail_price: String(koboToNaira(variant.retail_price_kobo)),
  stock_quantity: String(variant.stock_quantity),
  low_stock_threshold: String(variant.low_stock_threshold),
  sku: variant.sku || "",
  active: variant.active,
  wholesale: (variant.product_variant_wholesale || []).map((tier: any) => ({
    id: tier.id,
    min_quantity: String(tier.min_quantity),
    wholesale_price: String(koboToNaira(tier.wholesale_price_kobo)),
  })),
});
