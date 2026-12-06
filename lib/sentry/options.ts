import type { ErrorEvent } from "@sentry/nextjs";

import { redact } from "@/lib/log";

/**
 * Path tunnel Sentry: event browser dikirim ke domain sendiri, lalu server
 * meneruskannya ke Sentry. Lolos CSP connect-src 'self' dan ad-blocker.
 * Dikecualikan juga di matcher proxy.ts.
 */
export const SENTRY_TUNNEL_PATH = "/monitoring";

/**
 * Opsi Sentry yang dipakai bersama oleh client, server (Node), dan edge.
 * Tanpa DSN, Sentry.init tidak mengirim apa pun — jadi localhost/CI aman
 * walau env belum diisi (sama seperti integrasi opsional lain di proyek ini).
 */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || undefined,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  // Sampel trace kecil di produksi supaya kuota free tier tidak cepat habis.
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  // Jangan kirim IP, cookie, header auth, dsb. secara otomatis.
  sendDefaultPii: false,
  /** Samarkan data sensitif di extra/contexts dengan aturan yang sama seperti lib/log. */
  beforeSend(event: ErrorEvent): ErrorEvent {
    if (event.extra) event.extra = redact(event.extra) as ErrorEvent["extra"];
    if (event.contexts) event.contexts = redact(event.contexts) as ErrorEvent["contexts"];
    return event;
  },
};
