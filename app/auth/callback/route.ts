import { after, type NextRequest, NextResponse } from "next/server";

import { saveAccountLanguage } from "@/features/auth/language";
import { localeFromPathname, routing } from "@/i18n/routing";
import { loginErrorPath, safeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * Redirect target for Google OAuth and Supabase's default email links (PKCE,
 * `?code=`). Exchanges the code for a session, then redirects to `next`.
 * PKCE needs the code verifier cookie from the browser that started the flow.
 * `next` is already localized ("/en/account"), see callbackUrl in features/auth/actions.ts.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // The language the sign-in started in becomes the account's email language.
      const locale = localeFromPathname(next) ?? routing.defaultLocale;
      after(() => saveAccountLanguage(data.user.id, locale, data.user.user_metadata));
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(new URL(loginErrorPath(next), origin));
}
