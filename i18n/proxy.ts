import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";

import { isLocale, LOCALE_COOKIE, localeFromPathname, routing } from "./routing";

const handleI18nRouting = createMiddleware(routing);

/**
 * Locale routing for page requests: "/products" is served by app/[locale] with "id",
 * "/en/products" with "en". Route Handlers (/api, /auth) and files (robots.txt,
 * sitemap.xml) keep one URL for every language.
 */
export function routeLocale(request: NextRequest): NextResponse {
  if (!isPagePath(request.nextUrl.pathname)) return NextResponse.next({ request });
  return preferredLocaleRedirect(request) ?? handleI18nRouting(request);
}

export function isPagePath(pathname: string): boolean {
  // Page slugs never contain a dot (DB slug checks), files always do.
  return !/^\/(api|auth)(\/|$)/.test(pathname) && !/\.[^/]*$/.test(pathname);
}

/**
 * Visitors who picked another language in the switcher get it on unprefixed (Indonesian)
 * URLs too, e.g. a shared link or a bookmark.
 */
export function preferredLocaleRedirect(request: NextRequest): NextResponse | null {
  // Page loads only: redirecting a Server Action POST would break the action.
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
  if (!isLocale(preferred) || preferred === routing.defaultLocale) return null;

  const { pathname } = request.nextUrl;
  if (localeFromPathname(pathname)) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/${preferred}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}
