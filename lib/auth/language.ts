import { isLocale, type Locale, routing } from "@/i18n/routing";

/**
 * user_metadata key holding the language an account last used on the site. It lives in
 * user_metadata, not profiles, because Supabase's auth email templates can only read that
 * ({{ .Data.language }}). Not "locale": OAuth providers may send a standard `locale` claim,
 * which Supabase merges into user_metadata on every sign-in.
 */
export const ACCOUNT_LANGUAGE_KEY = "language";

/** The account's email language; Indonesian when never set (accounts made before i18n). */
export function accountLanguage(metadata: Record<string, unknown> | null | undefined): Locale {
  const value = metadata?.[ACCOUNT_LANGUAGE_KEY];
  return isLocale(value) ? value : routing.defaultLocale;
}
