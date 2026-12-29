import type { Metadata } from "next"; import PageHero from "@/components/ui/PageHero";
import { products, categories } from "@/data/demo"; import { ProductCard } from "@/components/products/Cards";
export const metadata:Metadata={title:"Shop Frozen Foods",description:"Browse Height Ventures frozen food products in Osogbo."};
export default async function Shop({searchParams}:{searchParams:Promise<{category?:string}>}){
 const {category}=await searchParams; const selected=categories.find(c=>c.slug===category);
 const shown=selected?products.filter(p=>p.category.toLowerCase().includes(selected.name.toLowerCase().split(" ")[0])):products;
 return <><PageHero eyebrow="Shop" title={selected?selected.name:"Shop Frozen Foods"} text="Browse quality frozen foods for your home or business. Phase 1 prices are illustrative, confirm current price and availability on WhatsApp." image="/images/hero.webp" alt="Frozen foods on ice"/>
 <section className="section"><p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 font-semibold">Demonstration catalogue for Phase 1. Full cart and live inventory arrive in Phase 2.</p>
 <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">{(shown.length?shown:products).map(p=><ProductCard key={p.id} product={p}/>)}</div></section></>}
