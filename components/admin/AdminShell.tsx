"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Boxes, FolderTree, LayoutDashboard, LogOut, Package, ReceiptText, Store } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";

const nav = [
  ["Dashboard", "/admin", LayoutDashboard],
  ["Products", "/admin/products", Package],
  ["Categories", "/admin/categories", FolderTree],
  ["Inventory", "/admin/inventory", Boxes],
  ["Orders", "/admin/orders", ReceiptText],
] as const;

export default function AdminShell({ email, children }: { email?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };
  return (
    <div className="min-h-screen bg-mist">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/admin" aria-label="Height Ventures admin dashboard" className="flex items-center gap-2"><LogoMark className="h-10 w-12" /><span className="leading-none"><span className="block font-black tracking-tight text-navy">HEIGHT <span className="text-emeraldbrand">VENTURES</span></span><span className="mt-1 block text-[10px] font-bold tracking-[.32em] text-slate-500">ADMIN</span></span></Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm font-semibold text-slate-500 sm:block">{email}</span>
            <Link href="/" className="btn-outline px-4 py-2 text-sm"><Store size={16} /> View Shop</Link>
            <button onClick={logout} className="btn-primary px-4 py-2 text-sm"><LogOut size={16} /> Logout</button>
          </div>
        </div>
        <nav aria-label="Admin" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3">
          {nav.map(([label, href, Icon]) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 font-bold transition ${active ? "bg-emeraldbrand text-white" : "bg-ice text-navy hover:bg-emerald-100"}`}>
                <Icon size={17} /> {label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
