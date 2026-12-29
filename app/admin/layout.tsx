import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import { AdminDeniedState, AdminSetupState } from "@/components/admin/SetupState";
import { getAdminContext } from "@/lib/admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAdminContext();
  if (!ctx.configured) {
    return (
      <div className="min-h-screen bg-mist px-4 py-14">
        <AdminSetupState />
      </div>
    );
  }
  if (!ctx.user) {
    // Middleware redirects to /admin/login. Login page renders without shell.
    return <>{children}</>;
  }
  if (!ctx.isAdmin) {
    return (
      <div className="min-h-screen bg-mist px-4 py-14">
        <AdminDeniedState email={ctx.user.email} />
      </div>
    );
  }
  return <AdminShell email={ctx.user.email}>{children}</AdminShell>;
}
