import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/env/public";
import type { Database } from "@/types/database.types";

/**
 * Per-request client with the user's session (cookies); respects RLS. Reads cookies(),
 * so callers must be inside <Suspense> and never inside "use cache".
 */
export async function createClient() {
  // Supabase reads the current time (token expiry) on every query. With Cache
  // Components + partial prefetching, cookies() is available during runtime prefetch,
  // so mark the remaining work as request-time only. In Server Actions / Route
  // Handlers io() resolves immediately.
  await io();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component (read-only cookies). Safe to ignore:
            // proxy.ts refreshes the session on every request.
          }
        },
      },
    },
  );
}
