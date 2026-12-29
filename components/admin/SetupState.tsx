import Link from "next/link";
import { DatabaseZap, ShieldAlert } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";

export function AdminSetupState() {
  return (
    <div className="mx-auto max-w-2xl rounded-[1.8rem] border border-amber-200 bg-amber-50 p-8 text-center shadow-soft">
      <LogoMark className="mx-auto h-16 w-20" />
      <h1 className="mt-4 flex items-center justify-center gap-2 text-3xl font-black text-navy">
        <DatabaseZap className="text-emeraldbrand" /> Backend Not Connected Yet
      </h1>
      <p className="mt-4 text-lg">
        The Height Ventures admin dashboard is built, but Supabase is not configured in this
        environment yet. No fake login is provided.
      </p>
      <ol className="mx-auto mt-6 grid max-w-md gap-2 text-left font-semibold text-navy">
        <li>1. Create the Supabase project.</li>
        <li>2. Run the database migration and seed.</li>
        <li>3. Add the two public environment variables in Vercel.</li>
        <li>4. Create the owner account and grant admin access.</li>
      </ol>
      <p className="mt-5">Exact steps are in <strong>SUPABASE_SETUP.md</strong> in the repository.</p>
      <Link href="/" className="btn-primary mt-7">Back to Shop</Link>
    </div>
  );
}

export function AdminDeniedState({ email }: { email?: string }) {
  return (
    <div className="mx-auto max-w-2xl rounded-[1.8rem] border border-red-200 bg-red-50 p-8 text-center shadow-soft">
      <ShieldAlert size={48} className="mx-auto text-red-600" />
      <h1 className="mt-4 text-3xl font-black text-navy">Access Denied</h1>
      <p className="mt-3 text-lg">
        {email ? <>The account <strong>{email}</strong> is signed in but is not an authorised Height Ventures administrator.</> : "This account is not an authorised Height Ventures administrator."}
      </p>
      <p className="mt-3">Ask the business owner to grant admin access in Supabase, then sign in again.</p>
      <Link href="/" className="btn-primary mt-7">Back to Shop</Link>
    </div>
  );
}
