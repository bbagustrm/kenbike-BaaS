import "server-only";

import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cache } from "react";

import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: Database["public"]["Enums"]["user_role"];
};

/**
 * Session data access layer. Verifies the JWT (getClaims), then reads the profile;
 * deduped per request with React cache(). Reads cookies(), so callers must be inside
 * <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role")
    .eq("id", data.claims.sub)
    .maybeSingle();
  if (!profile) return null;

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
    fullName: profile.full_name,
    avatarUrl: profile.avatar_url,
    role: profile.role,
  };
});

/**
 * Requires sign-in; otherwise redirects to /login with a return path. `nextPath` is
 * locale-neutral ("/checkout"); the login page sends the user back in their language.
 */
export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const href = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";
    redirect({ href, locale: await getLocale() });
  }
  return user;
}

/** Requires admin; otherwise 404 so admin pages stay hidden. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") notFound();
  return user;
}
