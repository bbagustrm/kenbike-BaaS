import * as Sentry from "@sentry/nextjs";

import { SENTRY_TUNNEL_PATH, sentryOptions } from "@/lib/sentry/options";

Sentry.init({
  ...sentryOptions,
  // Menjawab tunnel browser sebelum request sampai ke app (tanpa cookie/header).
  integrations: [Sentry.serveTunnelIntegration({ path: SENTRY_TUNNEL_PATH })],
});
