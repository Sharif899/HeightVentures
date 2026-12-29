export const variantToDraft = (v: any) => ({
  id: v.id,
  name: v.name,
  sku: v.sku || "",
  price: String(v.price),
  stock: String(v.stock),
  low_stock_threshold: String(v.low_stock_threshold),
  weight_kg: v.weight_kg ? String(v.weight_kg) : "",
  packaging: v.packaging || "",
  active: v.active,
  sort_order: String(v.sort_order),
  wholesale: (v.product_variant_wholesale || []).map((w: any) => ({
    min_quantity: String(w.min_quantity),
    unit_price: String(w.unit_price),
  })),
});
