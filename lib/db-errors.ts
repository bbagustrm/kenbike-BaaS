import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";

/** The minimal PostgREST/Postgres error shape needed to map messages. */
type DbError = { code?: string; message: string; details?: string | null };

export type DbErrorKey = keyof Messages["ServerError"]["db"];

/** Unique constraints with their own message; other duplicates get "unique_violation". */
const UNIQUE_CONSTRAINTS = [
  "categories_slug_key",
  "products_slug_key",
  "product_variants_sku_key",
] as const satisfies DbErrorKey[];

/** Codes our RPCs raise (`raise exception '<code>'`). */
const RAISED_CODES = [
  "forbidden",
  "product_requires_variant",
  "option_requires_values",
  "variant_options_mismatch",
  "duplicate_variant_combination",
  "invalid_initial_stock",
  "reason_required",
  "invalid_delta",
  "variant_not_found",
  "product_not_found",
  "invalid_product_ids",
  "product_in_active_order",
  "too_many_addresses",
  "default_address_required",
  "cart_empty",
  "address_not_found",
  "insufficient_stock",
  "invalid_courier",
  "invalid_shipping_cost",
  "order_not_cancellable",
  "order_not_found",
  "invalid_reason",
  "invalid_account",
  "refund_not_editable",
  "refund_not_found",
  "conversation_not_found",
  "invalid_comment",
  "comment_not_found",
  "reply_depth_exceeded",
  "comment_product_mismatch",
  "order_not_delivered",
  "already_reviewed",
  "invalid_rating",
  "review_too_long",
  "invalid_photos",
  "review_not_found",
  "invalid_reviewer_name",
  "invalid_review_date",
  "empty_message",
  "message_too_long",
  "invalid_attachments",
  "invalid_subject",
  "refund_account_missing",
  "proof_or_note_required",
  "invalid_proof_path",
  "last_admin",
  "user_not_found",
] as const satisfies DbErrorKey[];

/** The message key for a DB error; null when unknown, so the raw text (schema details) never reaches the client. */
export function dbErrorKey(error: DbError): DbErrorKey | null {
  // Our RPC exceptions go first because some reuse generic SQLSTATEs (e.g. 23505 for a
  // duplicate variant combination).
  const raised = RAISED_CODES.find(
    (code) => error.message === code || error.message.startsWith(`${code}:`),
  );
  if (raised) return raised;

  if (error.code === "23505") {
    return UNIQUE_CONSTRAINTS.find((name) => error.message.includes(name)) ?? "unique_violation";
  }
  if (error.code === "23503") return "foreign_key_violation";
  if (error.code === "23514") {
    return error.message.includes("quantity") ? "negative_stock" : "check_violation";
  }
  if (error.code === "42501") return "forbidden";
  return null;
}

/** Maps a DB error to a user-facing message in the request's language. */
export async function dbErrorMessage(error: DbError): Promise<string> {
  const key = dbErrorKey(error);
  const t = await getTranslations("ServerError");
  return key ? t(`db.${key}`) : t("generic");
}
