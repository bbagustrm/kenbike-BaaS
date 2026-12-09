"use server";

import { refresh, updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { ActionState } from "@/lib/action-state";
import { getCurrentUser } from "@/lib/auth/session";
import { dbErrorMessage } from "@/lib/db-errors";
import { rateLimit } from "@/lib/rate-limit";
import { getValidationT, serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";

import { isOwnReviewPhotoPath, reviewSchema } from "./schemas";

const uuid = z.uuid();
/** Pages and catalog are cached: revalidate the product whose reviews changed. */
async function invalidateOrderProducts(orderId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("order_items")
    .select("variant:product_variants (product:products (slug))")
    .eq("order_id", orderId);
  const slugs = new Set((data ?? []).map((i) => i.variant?.product?.slug).filter(Boolean));
  for (const slug of slugs) updateTag(`product:${slug}`);
  updateTag("products");
}

/** Buyer: review one of their delivered orders (once per order). */
export async function submitOrderReview(
  orderId: string,
  input: { rating: number; body: string; photoPaths: string[] },
): Promise<ActionState> {
  const t = await getTranslations("ReviewForm");
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  if (!uuid.safeParse(orderId).success) return { status: "error", message: t("orderNotFound") };
  const parsed = reviewSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? t("invalid") };
  }
  if (parsed.data.photoPaths.some((p) => !isOwnReviewPhotoPath(user.id, p))) {
    return { status: "error", message: t("invalidPhotos") };
  }
  if (!(await rateLimit("review", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_order_review", {
    p_order_id: orderId,
    p_rating: parsed.data.rating,
    p_body: parsed.data.body,
    p_photo_paths: parsed.data.photoPaths,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };

  await invalidateOrderProducts(orderId);
  refresh();
  return { status: "success", message: t("submitted") };
}

/** Buyer: "Nanti" (later), so the modal never shows for this order again. */
export async function dismissReviewPrompt(orderId: string): Promise<void> {
  if (!uuid.safeParse(orderId).success) return;
  const supabase = await createClient();
  await supabase.rpc("dismiss_review_prompt", { p_order_id: orderId });
}
