import * as Sentry from "@sentry/nextjs";

import { SENTRY_TUNNEL_PATH, sentryOptions } from "@/lib/sentry/options";

Sentry.init({ ...sentryOptions, tunnel: { path: SENTRY_TUNNEL_PATH } });

// Trace navigasi App Router.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
