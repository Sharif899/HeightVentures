import type { Metadata } from "next"; import { MapPin, MessageCircle, Phone } from "lucide-react";
import PageHero from "@/components/ui/PageHero"; import { site, whatsappLink } from "@/config/site";
export const metadata:Metadata={title:"Contact Us"};
export default function Page(){return <><PageHero eyebrow="Contact" title="Talk to Height Ventures" text="Order, ask about availability, or discuss wholesale needs on WhatsApp." image="/images/titus.webp" alt="Frozen fish on ice"/>
 <section className="section grid md:grid-cols-3 gap-6">
  <article className="rounded-3xl bg-white shadow-soft p-7 border"><MessageCircle className="text-emeraldbrand" size={32}/><h2 className="text-xl font-extrabold text-navy mt-4">WhatsApp</h2><p className="mt-2">Fastest way to order and confirm availability.</p><a className="btn-primary mt-5" href={whatsappLink()}>Chat Now</a></article>
  <article className="rounded-3xl bg-white shadow-soft p-7 border"><Phone className="text-emeraldbrand" size={32}/><h2 className="text-xl font-extrabold text-navy mt-4">Phone</h2><p className="mt-2 text-lg font-bold text-navy">{site.whatsappDisplay}</p></article>
  <article className="rounded-3xl bg-white shadow-soft p-7 border"><MapPin className="text-emeraldbrand" size={32}/><h2 className="text-xl font-extrabold text-navy mt-4">Location</h2><p className="mt-2 text-lg font-bold text-navy">{site.location}</p><p>Exact pickup address confirmed by the business on WhatsApp.</p></article>
 </section></>}
