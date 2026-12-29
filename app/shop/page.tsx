import type { Metadata } from "next"; import PageHero from "@/components/ui/PageHero";
import { categories } from "@/data/demo"; import ShopClient from "@/components/shop/ShopClient";
export const metadata:Metadata={title:"Shop Frozen Foods",description:"Search and shop Height Ventures frozen chicken, turkey, fish, seafood, meat and vegetables in Osogbo."};
export default async function Shop({searchParams}:{searchParams:Promise<{category?:string;q?:string}>}){
 const {category,q}=await searchParams; const selected=categories.find(c=>c.slug===category);
 return <><PageHero eyebrow="Shop" title={selected?selected.name:"Shop Frozen Foods"} text="Search, filter and add quality frozen foods to your cart, then send your order on WhatsApp." image="/images/hero.webp" alt="Frozen foods on ice"/>
 <section className="section pt-10"><p className="mb-8 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-3 font-semibold">Demonstration catalogue. Products and prices shown are illustrative until Height Ventures confirms live inventory and current prices on WhatsApp.</p>
 <ShopClient initialCategory={category??"all"} initialQuery={q??""}/></section></>}
