import { type NextRequest, NextResponse } from "next/server";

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
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL(loginErrorPath(next), origin));
}
