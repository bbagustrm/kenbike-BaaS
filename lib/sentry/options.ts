import type { ErrorEvent } from "@sentry/nextjs";

import { redact } from "@/lib/log";

/**
 * Sentry tunnel path: browser events go to our own domain and the server forwards them,
 * which passes CSP connect-src 'self' and ad blockers. Also excluded in proxy.ts's matcher.
 */
export const SENTRY_TUNNEL_PATH = "/monitoring";

/**
 * Sentry options shared by client, server (Node), and edge. Without a DSN nothing is
 * sent, so localhost/CI work without the env (like our other optional integrations).
 */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || undefined,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  // Low trace sampling in production to stay within the free tier quota.
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  // Never send IPs, cookies, auth headers, etc. automatically.
  sendDefaultPii: false,
  /** Redacts sensitive data in extra/contexts using the same rules as lib/log. */
  beforeSend(event: ErrorEvent): ErrorEvent {
    if (event.extra) event.extra = redact(event.extra) as ErrorEvent["extra"];
    if (event.contexts) event.contexts = redact(event.contexts) as ErrorEvent["contexts"];
    return event;
  },
};
