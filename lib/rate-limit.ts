import "server-only";

import { log } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";

/** Per-subject (user or IP), per-window limits for sensitive Server Actions. */
const RATE_LIMITS = {
  searchAreas: { limit: 30, windowSeconds: 60 },
  shippingRates: { limit: 20, windowSeconds: 60 },
  checkout: { limit: 5, windowSeconds: 60 },
  payOrder: { limit: 10, windowSeconds: 60 },
  syncPayment: { limit: 12, windowSeconds: 60 },
  documents: { limit: 20, windowSeconds: 60 },
  cancelOrder: { limit: 5, windowSeconds: 60 },
  refundAccount: { limit: 10, windowSeconds: 60 },
  chatMessage: { limit: 30, windowSeconds: 60 },
  chatStart: { limit: 5, windowSeconds: 60 },
  review: { limit: 5, windowSeconds: 60 },
  comment: { limit: 6, windowSeconds: 60 },
  // Anonymous, keyed by IP: password reset / resend emails (also caps email lookups).
  authEmail: { limit: 5, windowSeconds: 60 },
} as const;

type RateLimitedAction = keyof typeof RATE_LIMITS;

export const RATE_LIMITED_MESSAGE = "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";

/**
 * true = allowed. Fails open: if the check errors (DB trouble), the request proceeds
 * and the error is logged; rate limiting is an extra layer, not the only guard (RLS
 * and validation still apply).
 */
export async function rateLimit(action: RateLimitedAction, subject: string): Promise<boolean> {
  const { limit, windowSeconds } = RATE_LIMITS[action];
  const { data, error } = await createAdminClient().rpc("check_rate_limit", {
    p_key: `${action}:${subject}`,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    log("error", "rate_limit.check_failed", { action, message: error.message });
    return true;
  }
  return data;
}
