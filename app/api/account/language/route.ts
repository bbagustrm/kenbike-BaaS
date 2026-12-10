import { saveAccountLanguage } from "@/features/auth/language";
import { isLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";

/**
 * The language switcher reports the new language here so a signed-in account's emails
 * follow it. A Route Handler, not a Server Action: the switcher sends it with fetch
 * keepalive and reloads at once. Guests get 204 and nothing is stored.
 */
export async function POST(request: Request) {
  // Browsers always send Origin on cross-site POSTs, so this blocks forged requests.
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });

  const body: unknown = await request.json().catch(() => null);
  const locale = typeof body === "object" && body !== null && "locale" in body && body.locale;
  if (!isLocale(locale)) return new Response(null, { status: 400 });

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) await saveAccountLanguage(data.claims.sub, locale);
  return new Response(null, { status: 204 });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
