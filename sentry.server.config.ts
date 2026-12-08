import * as Sentry from "@sentry/nextjs";

import { SENTRY_TUNNEL_PATH, sentryOptions } from "@/lib/sentry/options";

Sentry.init({
  ...sentryOptions,
  // Answers the browser tunnel before the request reaches the app (no cookies/headers).
  integrations: [Sentry.serveTunnelIntegration({ path: SENTRY_TUNNEL_PATH })],
});
