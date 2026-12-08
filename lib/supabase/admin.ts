import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env/public";
import { supabaseServerEnv } from "@/lib/env/server";
import type { Database } from "@/types/database.types";

/**
 * Service role client: BYPASSES RLS. Only for webhooks, jobs, and service_role-only
 * RPCs (e.g. create_order), and only after the caller has verified the user and input.
 */
export function createAdminClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    supabaseServerEnv().SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
