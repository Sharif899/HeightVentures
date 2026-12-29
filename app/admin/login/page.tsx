"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole, LogIn } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminSetupState } from "@/components/admin/SetupState";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold text-navy outline-none focus:border-emeraldbrand focus:ring-2 focus:ring-emeraldbrand/30";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isSupabaseConfigured) return <AdminSetupState />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your admin email and password.");
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError("Backend not configured yet.");
      return;
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) {
      setError("Sign in failed. Check your email and password and try again.");
      return;
    }
    const next = params.get("next");
    router.push(next && next.startsWith("/admin") ? next : "/admin");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-[1.8rem] border border-slate-100 bg-white p-8 shadow-soft">
      <LogoMark className="mx-auto h-16 w-20" />
      <h1 className="mt-3 text-center text-3xl font-black text-navy">Admin Login</h1>
      <p className="mt-2 text-center font-semibold text-slate-500">Height Ventures business dashboard. Authorised owner access only.</p>
      <div className="mt-7 grid gap-4">
        <div>
          <label htmlFor="admin-email" className="font-extrabold text-navy">Email</label>
          <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1`} placeholder="owner@example.com" />
        </div>
        <div>
          <label htmlFor="admin-password" className="font-extrabold text-navy">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} mt-1`} placeholder="Your admin password" />
        </div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-6 w-full justify-center text-lg disabled:opacity-50">
        {busy ? <LockKeyhole size={19} /> : <LogIn size={19} />} {busy ? "Signing in..." : "Sign In"}
      </button>
      <p className="mt-4 text-center text-sm font-semibold text-slate-500">
        No public registration. Admin accounts are created by the owner in Supabase.
      </p>
      <Link href="/" className="mt-3 block text-center font-bold text-deep hover:underline">Back to Shop</Link>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-ice via-white to-emerald-50 px-4 py-14">
      <Suspense fallback={<p role="status" className="font-bold text-navy">Loading admin login...</p>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
