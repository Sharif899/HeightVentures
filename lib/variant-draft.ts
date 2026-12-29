import { koboToNaira } from "@/lib/orders";

export const variantToDraft = (v: any) => ({
  id: v.id,
  packaging_label: v.packaging_label || "",
  retail_price: String(koboToNaira(v.retail_price_kobo)),
  wholesale_price: v.wholesale_price_kobo ? String(koboToNaira(v.wholesale_price_kobo)) : "",
  original_price: v.original_price_kobo ? String(koboToNaira(v.original_price_kobo)) : "",
  stock_quantity: String(v.stock_quantity),
  low_stock_threshold: String(v.low_stock_threshold),
  sku: v.sku || "",
  active: v.active,
});
