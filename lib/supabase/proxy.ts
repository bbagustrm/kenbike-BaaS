import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { localeFromPathname, stripLocalePrefix } from "@/i18n/routing";
import { publicEnv } from "@/lib/env/public";
import type { Database } from "@/types/database.types";

/** Sign-in-only pages (optimistic redirect; authorization still happens on the server). */
const PROTECTED_PREFIXES = ["/account", "/checkout", "/admin"];
/** Guest-only pages: signed-in users are redirected away. */
const GUEST_ONLY = ["/login", "/register"];

const matches = (pathname: string, prefixes: string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

type CookieToSet = Parameters<SetAllCookies>[0][number];

/**
 * Refreshes the Supabase session on every request and writes the new cookies to the
 * response. This is NOT authorization: Server Actions, Route Handlers, and RLS still
 * verify the user themselves.
 *
 * `route` builds the response when no auth redirect applies (the locale routing). It runs
 * after the refresh, so the forwarded request already carries the new session cookies.
 */
export async function updateSession(
  request: NextRequest,
  route: (request: NextRequest) => NextResponse,
) {
  const refreshed: CookieToSet[] = [];
  const noStoreHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          // Also on the request, so this very render sees the new session.
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          refreshed.push(...cookiesToSet);
          Object.assign(noStoreHeaders, headers);
        },
      },
    },
  );

  // Must run before the response is built so the refreshed token gets written.
  const { data } = await supabase.auth.getClaims();
  const response = authRedirect(request, Boolean(data?.claims)) ?? route(request);

  // Every response, redirects included: a rotated refresh token that never reaches the
  // browser signs the user out.
  for (const { name, value, options } of refreshed) response.cookies.set(name, value, options);
  // Responses that set auth cookies must not be CDN-cached.
  for (const [key, value] of Object.entries(noStoreHeaders)) response.headers.set(key, value);
  return response;
}

/** Guests away from account pages, signed-in users away from login; in the page's language. */
export function authRedirect(request: NextRequest, isSignedIn: boolean): NextResponse | null {
  const { pathname, search } = request.nextUrl;
  const locale = localeFromPathname(pathname);
  const prefix = locale ? `/${locale}` : "";
  const path = stripLocalePrefix(pathname);

  if (!isSignedIn && matches(path, PROTECTED_PREFIXES)) {
    const url = request.nextUrl.clone();
    url.pathname = `${prefix}/login`;
    url.search = "";
    // Locale-neutral: the login action sends the user back in their language.
    url.searchParams.set("next", `${path}${search}`);
    return NextResponse.redirect(url);
  }

  if (isSignedIn && matches(path, GUEST_ONLY)) {
    const url = request.nextUrl.clone();
    url.pathname = prefix || "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return null;
}
