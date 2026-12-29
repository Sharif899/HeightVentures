// Later phase integration point. Only public anon configuration belongs in browser code.
// Never place a Supabase service role key in this project frontend.
export const supabaseConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
};
export const isSupabaseConfigured = Boolean(supabaseConfig.url && supabaseConfig.anonKey);
