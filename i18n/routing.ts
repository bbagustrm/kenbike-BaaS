import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["id", "en"],
  defaultLocale: "id",
  // Indonesian keeps the existing URLs; English lives under /en.
  localePrefix: "as-needed",
  // No Accept-Language detection: many Indonesian shoppers run their phone in English and
  // would land on a half-translated shop. Only an explicit choice counts (LOCALE_COOKIE).
  localeDetection: false,
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];

/**
 * The language picked in the switcher. proxy.ts sends Indonesian (unprefixed) URLs to the
 * picked language, so shared links and bookmarks open in it too.
 */
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return routing.locales.includes(value as Locale);
}

/** The locale named by a path's first segment, if any ("/en/products" → "en"). */
export function localeFromPathname(pathname: string): Locale | undefined {
  const segment = pathname.split("/")[1];
  return isLocale(segment) ? segment : undefined;
}

/** The path without its locale prefix ("/en/products" → "/products", "/en" → "/"). */
export function stripLocalePrefix(pathname: string): string {
  const locale = localeFromPathname(pathname);
  if (!locale) return pathname;
  return pathname.slice(locale.length + 1) || "/";
}
