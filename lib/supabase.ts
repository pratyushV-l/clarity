import { createClient } from "@supabase/supabase-js";

export const ENABLE_SUPABASE = process.env.NEXT_PUBLIC_ENABLE_SUPABASE === "true";

export function getSupabase() {
  if (!ENABLE_SUPABASE) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
}
