import { createClient } from "@supabase/supabase-js";

/**
 * Cookie-free read-only Supabase client safe for Next.js `unstable_cache`
 * and public ISR/data-cached queries.
 */
export function createPublicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
