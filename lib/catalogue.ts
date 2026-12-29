import type { Product } from "../types/index.ts";

export type SortKey = "featured" | "priceAsc" | "priceDesc" | "nameAsc" | "newest";
export type CatalogueFilters = {
  query?: string;
  categorySlug?: string;
  availability?: "all" | "available" | "unavailable";
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: SortKey;
};

export const basePrice = (p: Product) => Math.min(...p.packaging.map((o) => o.price));

export function searchProducts(products: Product[], query = ""): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter((p) =>
    [p.name, p.category, p.description, ...p.keywords].join(" ").toLowerCase().includes(q),
  );
}

export function filterProducts(products: Product[], f: CatalogueFilters): Product[] {
  let out = searchProducts(products, f.query ?? "");
  if (f.categorySlug && f.categorySlug !== "all") out = out.filter((p) => p.categorySlug === f.categorySlug);
  if (f.availability === "available") out = out.filter((p) => p.available);
  if (f.availability === "unavailable") out = out.filter((p) => !p.available);
  if (f.minPrice != null && Number.isFinite(f.minPrice)) out = out.filter((p) => basePrice(p) >= (f.minPrice as number));
  if (f.maxPrice != null && Number.isFinite(f.maxPrice)) out = out.filter((p) => basePrice(p) <= (f.maxPrice as number));
  const sort = f.sort ?? "featured";
  out = [...out].sort((a, b) => {
    if (sort === "priceAsc") return basePrice(a) - basePrice(b);
    if (sort === "priceDesc") return basePrice(b) - basePrice(a);
    if (sort === "nameAsc") return a.name.localeCompare(b.name);
    if (sort === "newest") return b.createdAt.localeCompare(a.createdAt);
    return Number(b.featured ?? false) - Number(a.featured ?? false) || Number(b.bestSeller ?? false) - Number(a.bestSeller ?? false) || a.name.localeCompare(b.name);
  });
  return out;
}

export const findProduct = (products: Product[], slug: string) => products.find((p) => p.slug === slug);
export const relatedProducts = (products: Product[], product: Product, limit = 4) =>
  products.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, limit);
