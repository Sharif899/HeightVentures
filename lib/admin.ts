import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type AdminContext = {
  configured: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any | null;
  user: { id: string; email?: string } | null;
  isAdmin: boolean;
};

/** Resolve the signed in user and whether they are an authorised admin. */
export async function getAdminContext(): Promise<AdminContext> {
  if (!isSupabaseConfigured) return { configured: false, supabase: null, user: null, isAdmin: false };
  const supabase = await createClient();
  if (!supabase) return { configured: false, supabase: null, user: null, isAdmin: false };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { configured: true, supabase, user: null, isAdmin: false };
  const { data } = await supabase
    .from("admin_profiles")
    .select("user_id, role, active")
    .eq("user_id", user.id)
    .maybeSingle();
  return {
    configured: true,
    supabase,
    user: { id: user.id, email: user.email },
    isAdmin: Boolean(data && data.role === "admin" && data.active),
  };
}
