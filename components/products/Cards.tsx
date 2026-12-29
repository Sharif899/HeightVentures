"use client";
import Image from "next/image"; import Link from "next/link";
import { ArrowRight, Eye, ShoppingCart } from "lucide-react";
import type { Category, Product } from "@/types"; import { naira } from "@/lib/format";
import { basePrice } from "@/lib/catalogue"; import { useCart } from "@/components/cart/CartProvider";
export function CategoryCard({category}:{category:Category}){
 return <article id={category.slug} className="group bg-white rounded-[1.6rem] overflow-hidden shadow-soft border border-slate-100 hover:-translate-y-1 transition duration-300">
  <div className="relative h-48 overflow-hidden"><Image src={category.image} alt={category.alt} fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition duration-500"/></div>
  <div className="p-5"><h3 className="text-xl font-extrabold text-navy">{category.name}</h3><p className="text-slate-600 mt-2 min-h-12">{category.description}</p>
  <Link href={`/shop?category=${category.slug}`} className="mt-4 inline-flex items-center gap-2 font-bold text-emeraldbrand">Explore Category <ArrowRight size={17}/></Link></div></article>;
}
export function ProductCard({product}:{product:Product}){
 const {add}=useCart();
 const first=product.packaging[0];
 const discount=first.originalPrice?Math.round((1-first.price/first.originalPrice)*100):0;
 return <article className="group bg-white rounded-[1.6rem] overflow-hidden shadow-soft border border-slate-100 hover:-translate-y-1 transition duration-300 flex flex-col">
  <Link href={`/products/${product.slug}`} className="relative block h-52 overflow-hidden" aria-label={`View ${product.name} details`}>
   <Image src={product.image} alt={product.alt} fill sizes="(max-width:768px) 100vw, 25vw" className="object-cover group-hover:scale-105 transition duration-500"/>
   <span className="absolute left-3 top-3 flex gap-2">{product.bestSeller&&<span className="badge bg-navy">Best Seller</span>}{discount>0&&<span className="badge bg-emeraldbrand">Save {discount}%</span>}</span>
   <span className={`absolute right-3 top-3 badge ${product.available?"bg-white text-deep":"bg-red-600 text-white"}`}>{product.available?"Available":"Out of stock"}</span></Link>
  <div className="p-5 flex flex-col grow"><p className="text-xs font-bold tracking-widest uppercase text-emeraldbrand">{product.category}</p>
   <h3 className="text-lg font-extrabold text-navy mt-1"><Link href={`/products/${product.slug}`} className="hover:text-deep">{product.name}</Link></h3>
   <p className="text-sm text-slate-500">From {first.label} · {product.packaging.length} packaging option{product.packaging.length>1?"s":""} · Illustrative price</p>
   <div className="mt-3 flex items-baseline gap-2"><span className="text-2xl font-black text-deep">{naira(basePrice(product))}</span>{first.originalPrice&&<span className="line-through text-slate-400">{naira(first.originalPrice)}</span>}</div>
   <div className="mt-auto grid grid-cols-[1fr_auto] gap-2 pt-4">
    <button disabled={!product.available} onClick={()=>add(product,first.id,1)} className="btn-primary justify-center px-4 disabled:opacity-40 disabled:hover:translate-y-0" aria-label={product.available?`Add ${product.name} ${first.label} to cart`:`${product.name} unavailable`}><ShoppingCart size={17}/> {product.available?"Add to Cart":"Unavailable"}</button>
    <Link href={`/products/${product.slug}`} aria-label={`View details for ${product.name}`} className="iconbtn border border-emeraldbrand text-emeraldbrand" title="View Details"><Eye size={19}/></Link>
   </div>
   <Link href={`/products/${product.slug}`} className="mt-3 inline-flex items-center gap-1 font-bold text-deep hover:underline">View Details <ArrowRight size={15}/></Link>
  </div></article>;
}
