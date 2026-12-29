"use client";
import Image from "next/image"; import Link from "next/link"; import { useState } from "react";
import { ArrowRight, Check, MessageCircle, ShoppingCart } from "lucide-react";
import type { Category, Product } from "@/types"; import { naira } from "@/lib/format"; import { whatsappLink } from "@/config/site";
export function CategoryCard({category}:{category:Category}){
 return <article id={category.slug} className="group bg-white rounded-[1.6rem] overflow-hidden shadow-soft border border-slate-100 hover:-translate-y-1 transition duration-300">
  <div className="relative h-48 overflow-hidden"><Image src={category.image} alt={category.alt} fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition duration-500"/></div>
  <div className="p-5"><h3 className="text-xl font-extrabold text-navy">{category.name}</h3><p className="text-slate-600 mt-2 min-h-12">{category.description}</p>
  <Link href={`/shop?category=${category.slug}`} className="mt-4 inline-flex items-center gap-2 font-bold text-emeraldbrand">Explore Category <ArrowRight size={17}/></Link></div></article>;
}
export function ProductCard({product}:{product:Product}){
 const [notice,setNotice]=useState(false);
 const discount=product.originalPrice?Math.round((1-product.price/product.originalPrice)*100):0;
 return <article className="group bg-white rounded-[1.6rem] overflow-hidden shadow-soft border border-slate-100 hover:-translate-y-1 transition duration-300 flex flex-col">
  <div className="relative h-52 overflow-hidden"><Image src={product.image} alt={product.alt} fill sizes="(max-width:768px) 100vw, 25vw" className="object-cover group-hover:scale-105 transition duration-500"/>
   <div className="absolute left-3 top-3 flex gap-2">{product.bestSeller&&<span className="badge bg-navy">Best Seller</span>}{discount>0&&<span className="badge bg-emeraldbrand">Save {discount}%</span>}</div>
   <span className={`absolute right-3 top-3 badge ${product.available?"bg-white text-deep":"bg-red-600 text-white"}`}>{product.available?"Available":"Out of stock"}</span></div>
  <div className="p-5 flex flex-col grow"><p className="text-xs font-bold tracking-widest uppercase text-emeraldbrand">{product.category}</p>
   <h3 className="text-lg font-extrabold text-navy mt-1">{product.name}</h3><p className="text-sm text-slate-500">{product.unit} · Illustrative price</p>
   <div className="mt-3 flex items-baseline gap-2"><span className="text-2xl font-black text-deep">{naira(product.price)}</span>{product.originalPrice&&<span className="line-through text-slate-400">{naira(product.originalPrice)}</span>}</div>
   <div className="mt-4 grid grid-cols-[1fr_auto] gap-2 mt-auto pt-2">
    <button disabled={!product.available} onClick={()=>setNotice(true)} className="btn-primary justify-center disabled:opacity-40"><ShoppingCart size={17}/> Add to Cart</button>
    <a aria-label={`Order ${product.name} on WhatsApp`} href={whatsappLink(`Hello Height Ventures, I want to order ${product.name} (${product.unit}). Please confirm availability and price.`)} className="iconbtn border border-emeraldbrand text-emeraldbrand"><MessageCircle size={19}/></a>
   </div>
   {notice&&<p role="status" className="mt-3 text-sm bg-ice text-navy rounded-xl p-3 flex gap-2"><Check size={17} className="text-emeraldbrand shrink-0"/>Cart arrives in Phase 2. Use WhatsApp now to order this item.</p>}
  </div></article>;
}
