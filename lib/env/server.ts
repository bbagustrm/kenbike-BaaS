import "server-only";

import { z } from "zod";

// Each integration is validated on first use, so unfinished features (e.g. Midtrans
// before M6) don't force their env vars to be set.
function lazyEnv<T extends z.ZodType>(name: string, schema: T): () => z.infer<T> {
  let cached: z.infer<T> | undefined;
  return () => {
    if (cached) return cached;
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(
        `Environment ${name} tidak valid:\n${z.prettifyError(parsed.error)}\nLihat .env.example.`,
      );
    }
    cached = parsed.data;
    return cached;
  };
}

export const supabaseServerEnv = lazyEnv(
  "Supabase (server)",
  z.object({ SUPABASE_SERVICE_ROLE_KEY: z.string().min(1) }),
);

export const midtransEnv = lazyEnv(
  "Midtrans",
  z.object({
    MIDTRANS_SERVER_KEY: z.string().min(1),
    MIDTRANS_IS_PRODUCTION: z.stringbool().default(false),
  }),
);

export const biteshipEnv = lazyEnv(
  "Biteship",
  z.object({
    BITESHIP_API_KEY: z.string().min(1),
    /** Comma-separated courier codes to offer (see the Biteship docs). */
    BITESHIP_COURIERS: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z
        .string()
        .regex(/^[a-z_]+(,[a-z_]+)*$/)
        .default("jne,jnt,sicepat,anteraja"),
    ),
  }),
);

/** Separate from biteshipEnv: only the webhook needs it (M7). */
export const biteshipWebhookEnv = lazyEnv(
  "Biteship webhook",
  z.object({ BITESHIP_WEBHOOK_SECRET: z.string().min(1) }),
);

/**
 * Transactional email (Resend). Optional: without RESEND_API_KEY emails are only
 * logged. MAIL_DEV_TO redirects ALL email to one inbox (localhost/preview; without a
 * verified domain Resend only delivers to the account owner).
 */
export const emailEnv = lazyEnv(
  "Email (Resend)",
  z.object({
    RESEND_API_KEY: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
    MAIL_FROM: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.string().min(3).default("KenBike <onboarding@resend.dev>"),
    ),
    MAIL_DEV_TO: z.preprocess((v) => (v === "" ? undefined : v), z.email().optional()),
    /** Admin email for new message/question notifications (optional). */
    ADMIN_NOTIFY_EMAIL: z.preprocess((v) => (v === "" ? undefined : v), z.email().optional()),
  }),
);

/** Discord webhook for ops alerts. Optional: without it alerts are only logged. */
export const opsEnv = lazyEnv(
  "Ops alert",
  z.object({ OPS_DISCORD_WEBHOOK_URL: z.string().optional() }),
);
