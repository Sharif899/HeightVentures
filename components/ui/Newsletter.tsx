"use client"; import { useState } from "react"; import { Mail, MessageCircle } from "lucide-react"; import { whatsappLink } from "@/config/site";
export default function Newsletter(){
 const [email,setEmail]=useState(""); const [message,setMessage]=useState("");
 function submit(e:React.FormEvent){e.preventDefault();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setMessage("Enter a valid email address.");return;}
  setMessage("Email subscriptions are not connected yet, so nothing was submitted. Message us on WhatsApp for latest offers.");}
 return <form onSubmit={submit} className="mt-6 max-w-xl mx-auto" noValidate>
  <div className="flex flex-col sm:flex-row gap-3"><label className="sr-only" htmlFor="newsletter-email">Email address</label>
  <div className="relative grow"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19}/><input id="newsletter-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your email address" className="w-full rounded-full border border-slate-200 bg-white py-3.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-emeraldbrand"/></div>
  <button className="btn-primary justify-center" type="submit">Subscribe</button></div>
  {message&&<p role="status" className="mt-4 text-navy bg-white rounded-2xl p-4">{message} <a className="font-bold text-emeraldbrand inline-flex gap-1 items-center" href={whatsappLink("Hello Height Ventures, please send me your latest frozen food offers.")}><MessageCircle size={16}/>WhatsApp us</a></p>}
 </form>;
}
