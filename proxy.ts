import type { NextRequest } from "next/server";

import { routeLocale } from "@/i18n/proxy";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request, routeLocale);
}

export const config = {
  matcher: [
    // Skip static assets, images, webhooks (no session), Vercel internals, and the Sentry tunnel.
    "/((?!_next/static|_next/image|_vercel|favicon.ico|api/webhooks|monitoring|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
