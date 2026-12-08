import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env/public";
import type { Database } from "@/types/database.types";

/**
 * Cookieless anon client for public data (catalog). Safe inside "use cache" since it
 * never reads cookies(): results are the same for everyone and limited to rows RLS
 * allows `anon`. Not for per-user data; use lib/supabase/server.ts.
 */
export function createPublicClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
