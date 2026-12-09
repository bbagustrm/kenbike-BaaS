import { localeFromPathname, routing } from "@/i18n/routing";

/**
 * Validates the post-login redirect target (`next`) to prevent open redirects to other
 * domains. Only internal paths pass.
 */
export function safeNextPath(raw: unknown, fallback = "/"): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 512) return fallback;
  // Browsers read "//evil.com" and "/\evil.com" as external URLs.
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  // Reject control characters (e.g. tab/newline, which browsers strip when parsing URLs).
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  return raw;
}

/**
 * The login page with an error flag, for the auth route handlers (which have no language
 * of their own): in the language of `next`, which arrives localized ("/en/account").
 */
export function loginErrorPath(next: string): string {
  const locale = localeFromPathname(next) ?? routing.defaultLocale;
  return `${locale === routing.defaultLocale ? "" : `/${locale}`}/login?error=link`;
}
