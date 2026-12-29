import Image from "next/image";
export default function PageHero({eyebrow,title,text,image,alt}:{eyebrow:string;title:string;text:string;image:string;alt:string}){
 return <section className="relative overflow-hidden bg-ice"><div className="snow"/><div className="relative mx-auto max-w-7xl px-4 py-14 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
 <div><p className="eyebrow">{eyebrow}</p><h1 className="mt-3 text-4xl sm:text-6xl font-black text-navy tracking-tight">{title}</h1><p className="mt-5 text-lg max-w-xl">{text}</p></div>
 <div className="relative h-72 sm:h-96 rounded-[2rem] overflow-hidden shadow-soft border-8 border-white"><Image src={image} alt={alt} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover"/></div>
 </div></section>}
