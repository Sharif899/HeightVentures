import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import ShopClient from "@/components/shop/ShopClient";
import { getCatalogue } from "@/lib/storefront";
import { whatsappLink } from "@/config/site";
export const metadata: Metadata = { title: "Shop Frozen Foods", description: "Search and shop Height Ventures frozen chicken, turkey, fish, seafood, meat and vegetables in Osogbo." };
export const dynamic = "force-dynamic";
export default async function Shop({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const { category, q } = await searchParams;
  const catalogue = await getCatalogue();
  const selected = catalogue.categories.find((c) => c.slug === category);
  return (<>
    <PageHero eyebrow="Shop" title={selected ? selected.name : "Shop Frozen Foods"} text="Search, filter and add quality frozen foods to your cart, then send your order on WhatsApp." image="/images/hero.webp" alt="Frozen foods on ice" />
    <section className="section pt-10">
      {catalogue.message && <p className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-semibold text-amber-900">{catalogue.message}</p>}
      {catalogue.source === "unavailable" ? (
        <div className="rounded-[1.6rem] bg-ice px-6 py-14 text-center"><h2 className="text-2xl font-extrabold text-navy">Catalogue temporarily unavailable</h2><p className="mx-auto mt-2 max-w-md">Please order on WhatsApp and Height Ventures will confirm availability and current prices.</p><a href={whatsappLink()} className="btn-primary mt-6">Order on WhatsApp</a></div>
      ) : catalogue.products.length === 0 ? (
        <div className="rounded-[1.6rem] bg-ice px-6 py-14 text-center"><h2 className="text-2xl font-extrabold text-navy">No products listed yet</h2><p className="mx-auto mt-2 max-w-md">Height Ventures is adding verified products. Please enquire on WhatsApp meanwhile.</p><a href={whatsappLink()} className="btn-primary mt-6">Enquire on WhatsApp</a></div>
      ) : (
        <ShopClient initialCategory={category ?? "all"} initialQuery={q ?? ""} products={catalogue.products} categories={catalogue.categories} />
      )}
    </section></>);
}
