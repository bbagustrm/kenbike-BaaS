import type { Locale } from "./routing";

/**
 * Admin-entered content with an optional English version (product name, description):
 * English pages show it when filled in, otherwise the Indonesian original.
 */
export function localized<T>(locale: Locale, id: T, en: T | null | undefined): T {
  return locale === "en" && en != null && en !== "" ? en : id;
}
