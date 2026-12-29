import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

/**
 * Server client using the public anon key plus the signed in user's cookies.
 * Row Level Security decides what this client may read or write.
 * No service role key is used anywhere in this application: order creation and
 * stock deduction run through security definer RPCs, and admin writes run as
 * the authenticated admin under RLS.
 */
export async function createClient() {
  if (!isSupabaseConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component render. Middleware refreshes sessions.
        }
      },
    },
  });
}
