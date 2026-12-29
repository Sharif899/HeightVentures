"use client";
import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import type { Category, Product } from "@/types";
import { filterProducts, type SortKey } from "@/lib/catalogue";
import { ProductCard } from "@/components/products/Cards";

const inputCls = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold text-navy outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30";

export default function ShopClient({ initialCategory = "all", initialQuery = "", products, categories }: { initialCategory?: string; initialQuery?: string; products: Product[]; categories: Category[] }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(categories.some((c) => c.slug === initialCategory) ? initialCategory : "all");
  const [availability, setAvailability] = useState<"all" | "available" | "unavailable">("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => { setQuery(initialQuery); }, [initialQuery]);
  useEffect(() => { if (categories.some((c) => c.slug === initialCategory)) setCategory(initialCategory); }, [categories, initialCategory]);

  const shown = useMemo(() => filterProducts(products, {
    query, categorySlug: category, availability,
    minPrice: minPrice === "" ? null : Number(minPrice),
    maxPrice: maxPrice === "" ? null : Number(maxPrice),
    sort,
  }), [products, query, category, availability, minPrice, maxPrice, sort]);

  const clear = () => { setQuery(""); setCategory("all"); setAvailability("all"); setMinPrice(""); setMaxPrice(""); setSort("featured"); };
  const active = query || category !== "all" || availability !== "all" || minPrice || maxPrice;

  const filterPanel = (prefix: string) => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      <div>
        <label htmlFor={`${prefix}-category`} className="font-bold text-navy">Category</label>
        <select id={`${prefix}-category`} value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} mt-1`}>
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${prefix}-availability`} className="font-bold text-navy">Availability</label>
        <select id={`${prefix}-availability`} value={availability} onChange={(e) => setAvailability(e.target.value as typeof availability)} className={`${inputCls} mt-1`}>
          <option value="all">All Products</option>
          <option value="available">Available Only</option>
          <option value="unavailable">Out of Stock</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${prefix}-min`} className="font-bold text-navy">Min Price ₦</label>
          <input id={`${prefix}-min`} type="number" min="0" inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" className={`${inputCls} mt-1`} />
        </div>
        <div>
          <label htmlFor={`${prefix}-max`} className="font-bold text-navy">Max Price ₦</label>
          <input id={`${prefix}-max`} type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Any" className={`${inputCls} mt-1`} />
        </div>
      </div>
      <div>
        <label htmlFor={`${prefix}-sort`} className="font-bold text-navy">Sort By</label>
        <select id={`${prefix}-sort`} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={`${inputCls} mt-1`}>
          <option value="featured">Featured</option>
          <option value="priceAsc">Price: Low to High</option>
          <option value="priceDesc">Price: High to Low</option>
          <option value="nameAsc">Name: A to Z</option>
          <option value="newest">Newest</option>
        </select>
      </div>
      {active && <button onClick={clear} className="btn-outline justify-center"><RotateCcw size={16} /> Clear Filters</button>}
    </div>
  );

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative grow">
          <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <label htmlFor="shop-search" className="sr-only">Search products</label>
          <input id="shop-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chicken, catfish, prawns, vegetables" className="w-full rounded-full border border-slate-200 bg-white py-3.5 pl-11 pr-11 font-semibold text-navy shadow-soft outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30" />
          {query && <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-navy hover:bg-ice"><X size={17} /></button>}
        </div>
        <button onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} className="btn-outline justify-center lg:hidden"><SlidersHorizontal size={17} /> Filters and Sort</button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Quick categories">
        <button onClick={() => setCategory("all")} className={`rounded-full px-4 py-2 font-bold transition ${category === "all" ? "bg-emeraldbrand text-white" : "bg-ice text-navy hover:bg-emerald-100"}`}>All</button>
        {categories.map((c) => (
          <button key={c.slug} onClick={() => setCategory(c.slug)} className={`rounded-full px-4 py-2 font-bold transition ${category === c.slug ? "bg-emeraldbrand text-white" : "bg-ice text-navy hover:bg-emerald-100"}`}>{c.name}</button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-36 rounded-[1.6rem] border border-slate-100 bg-mist p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-navy"><SlidersHorizontal size={18} className="text-emeraldbrand" /> Filter Products</h2>
            {filterPanel("desktop")}
          </div>
        </aside>
        <div>
          {filtersOpen && <div className="mb-6 rounded-[1.6rem] border border-slate-100 bg-mist p-5 lg:hidden">{filterPanel("mobile")}</div>}
          <p role="status" className="font-bold text-navy">{shown.length} product{shown.length === 1 ? "" : "s"} found{query ? <> for “{query}”</> : null}</p>
          {shown.length === 0 ? (
            <div className="mt-6 rounded-[1.6rem] bg-ice px-6 py-14 text-center">
              <SearchX size={44} className="mx-auto text-emeraldbrand" />
              <h2 className="mt-4 text-2xl font-extrabold text-navy">No products match your search</h2>
              <p className="mx-auto mt-2 max-w-md">Try a different name or category, or clear the filters to see the full catalogue.</p>
              <button onClick={clear} className="btn-primary mt-6"><RotateCcw size={16} /> Clear Search and Filters</button>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
