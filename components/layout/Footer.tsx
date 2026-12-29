import Link from "next/link"; import { MapPin, MessageCircle, Phone } from "lucide-react";
import Logo from "@/components/ui/Logo"; import { site, whatsappLink } from "@/config/site";
const cols:[string,[string,string][]][]=[
 ["Company",[["About Us","/about"],["Contact Us","/contact"],["Our Products","/shop"]]],
 ["Shopping",[["Shop All","/shop"],["Chicken","/shop?category=chicken"],["Turkey","/shop?category=turkey"],["Fish","/shop?category=fish"],["Seafood","/shop?category=seafood"],["Meat","/shop?category=meat"],["Vegetables","/shop?category=vegetables"],["Your Cart","/cart"],["Checkout","/checkout"]]],
 ["Customer Support",[["Frequently Asked Questions","/faq"],["Delivery Information","/delivery"],["Privacy Policy","/privacy"],["Terms and Conditions","/terms"]]],
];
export default function Footer(){return <footer className="bg-navy text-white mt-0"><div className="mx-auto max-w-7xl px-4 py-14 grid gap-10 md:grid-cols-2 lg:grid-cols-5">
 <div className="lg:col-span-2"><div className="bg-white rounded-2xl inline-block px-3 py-2"><Logo/></div><p className="mt-5 text-white/75 max-w-sm">Premium frozen chicken, turkey, fish, seafood, meat and vegetables for households and businesses in Osogbo.</p>
 <div className="mt-5 grid gap-2 text-white/85"><span className="flex gap-2"><MapPin size={18}/>{site.location}</span><a className="flex gap-2 hover:underline" href={whatsappLink()}><Phone size={18}/>{site.whatsappDisplay}</a><a className="flex gap-2 hover:underline" href={whatsappLink()}><MessageCircle size={18}/>Chat on WhatsApp</a></div></div>
 {cols.map(([title,links])=><nav key={title} aria-label={title}><h3 className="font-bold text-lg mb-4">{title}</h3><ul className="grid gap-3 text-white/75">{links.map(([label,href])=><li key={label}><Link className="hover:text-white hover:underline" href={href}>{label}</Link></li>)}</ul></nav>)}
</div><div className="border-t border-white/15"><div className="mx-auto max-w-7xl px-4 py-5 text-sm text-white/65 flex flex-wrap justify-between gap-2"><span>© {new Date().getFullYear()} Height Ventures. All rights reserved.</span><span>Retail and wholesale frozen foods.</span></div></div></footer>}
