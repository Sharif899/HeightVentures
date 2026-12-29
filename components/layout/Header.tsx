"use client";
import Link from "next/link"; import { useState } from "react";
import { Menu, X, Search, ShoppingCart, MapPin, Phone, MessageCircle } from "lucide-react";
import Logo from "@/components/ui/Logo"; import { site, whatsappLink } from "@/config/site";
const nav=[["Home","/"],["Shop","/shop"],["Categories","/categories"],["About Us","/about"],["Contact","/contact"]];
export default function Header(){
 const [open,setOpen]=useState(false);
 return <header className="sticky top-0 z-50 shadow-[0_8px_30px_rgba(16,42,67,.08)]">
  <div className="bg-deep text-white text-xs sm:text-sm"><div className="mx-auto max-w-7xl px-4 py-2 flex items-center justify-between gap-3"><p className="font-semibold">Quality Frozen Foods in Osogbo, Nigeria</p><div className="hidden sm:flex items-center gap-5"><a className="flex gap-1 items-center hover:underline" href={whatsappLink()}><Phone size={15}/>{site.whatsappDisplay}</a><span className="flex gap-1 items-center"><MapPin size={15}/>{site.location}</span></div></div></div>
  <div className="bg-white/95 backdrop-blur"><div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between gap-3">
   <Logo/>
   <nav className="hidden lg:flex items-center gap-8 font-semibold text-navy" aria-label="Main navigation">{nav.map(([label,href])=><Link key={href} href={href} className="hover:text-emeraldbrand transition">{label}</Link>)}</nav>
   <div className="flex items-center gap-2">
    <Link href="/shop" aria-label="Search products" className="iconbtn hidden sm:grid"><Search size={21}/></Link>
    <Link href="/shop" aria-label="Shopping cart, Phase 2" className="iconbtn relative"><ShoppingCart size={21}/><span className="absolute -top-1 -right-1 bg-emeraldbrand text-white text-[10px] font-bold rounded-full h-5 w-5 grid place-items-center">0</span></Link>
    <a href={whatsappLink()} className="hidden md:inline-flex btn-primary"><MessageCircle size={18}/> Order Now</a>
    <button className="iconbtn lg:hidden" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
   </div></div>
   {open&&<nav className="lg:hidden border-t bg-white px-4 py-4 grid gap-1 font-semibold text-navy" aria-label="Mobile navigation">{nav.map(([label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="rounded-xl px-3 py-3 hover:bg-ice">{label}</Link>)}<a href={whatsappLink()} className="btn-primary justify-center mt-2"><MessageCircle size={18}/> Order on WhatsApp</a></nav>}
  </div></header>;
}
