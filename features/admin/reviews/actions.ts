"use server";

import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import {
  isOwnReviewPhotoPath,
  MAX_REVIEW_LENGTH,
  MAX_REVIEW_PHOTOS,
} from "@/features/reviews/schemas";
import { notifyReviewReply } from "@/features/notifications/notify";
import type { ActionState } from "@/lib/action-state";
import { getCurrentUser } from "@/lib/auth/session";
import { dbErrorMessage } from "@/lib/db-errors";
import { getValidationT, serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";
import type { ValidationT } from "@/lib/validation";

import { assertAdminAction } from "../guard";

const uuid = z.uuid();

async function reviewNotFound(): Promise<ActionState> {
  return { status: "error", message: await serverError("db.review_not_found") };
}

/** Product and catalog pages are cached: revalidate the product this review belongs to. */
async function invalidateReviewProducts(reviewId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("review_products")
    .select("product:products (slug)")
    .eq("review_id", reviewId);
  for (const row of data ?? []) if (row.product?.slug) updateTag(`product:${row.product.slug}`);
  updateTag("products");
}

const replySchema = (t: ValidationT) =>
  z
    .string()
    .trim()
    .max(MAX_REVIEW_LENGTH, { error: t("replyMax", { max: MAX_REVIEW_LENGTH }) });

/** Replies to a review (empty = remove reply). Shown with an Admin badge. */
export async function replyReview(reviewId: string, reply: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(reviewId).success) return reviewNotFound();
  const parsed = replySchema(await getValidationT()).safeParse(reply);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]!.message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_reply_review", {
    p_review_id: reviewId,
    p_reply: parsed.data,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  await invalidateReviewProducts(reviewId);
  if (parsed.data) after(() => notifyReviewReply(reviewId, parsed.data));
  refresh();
  const t = await getTranslations("Admin.reviews.notices");
  return { status: "success", message: parsed.data ? t("replySaved") : t("replyRemoved") };
}

/** Deletes a review (soft delete; the product rating recalculates automatically). */
export async function deleteReview(reviewId: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(reviewId).success) return reviewNotFound();

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_review", { p_review_id: reviewId });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  await invalidateReviewProducts(reviewId);
  refresh();
  const t = await getTranslations("Admin.reviews.notices");
  return { status: "success", message: t("deleted") };
}

const importSchema = (t: ValidationT) =>
  z.object({
    productId: z.uuid({ error: t("productRequired") }),
    reviewerName: z
      .string()
      .trim()
      .min(1, { error: t("reviewerNameRequired") })
      .max(100, { error: t("nameMax", { max: 100 }) }),
    rating: z
      .number()
      .int()
      .min(1, { error: t("ratingRequired") })
      .max(5),
    body: z.string().trim().max(MAX_REVIEW_LENGTH),
    date: z.iso.date({ error: t("dateInvalid") }).optional(),
    variantLabel: z.string().trim().max(300).optional(),
    photoPaths: z.array(z.string()).max(MAX_REVIEW_PHOTOS),
  });

/** Adds a review manually (e.g. migrated from Shopee) with its original date. */
export async function importReview(
  input: z.input<ReturnType<typeof importSchema>>,
): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const parsed = importSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]!.message };
  const user = await getCurrentUser();
  if (!user || parsed.data.photoPaths.some((p) => !isOwnReviewPhotoPath(user.id, p))) {
    return { status: "error", message: await serverError("db.invalid_photos") };
  }

  const supabase = await createClient();
  const { data: reviewId, error } = await supabase.rpc("admin_import_review", {
    p_product_id: parsed.data.productId,
    p_reviewer_name: parsed.data.reviewerName,
    p_rating: parsed.data.rating,
    p_body: parsed.data.body,
    // Start of the WIB day: no timezone shift, and today is not treated as the future.
    p_created_at: parsed.data.date ? `${parsed.data.date}T00:00:00+07:00` : undefined,
    p_photo_paths: parsed.data.photoPaths,
    p_variant_label: parsed.data.variantLabel || undefined,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  await invalidateReviewProducts(reviewId);
  refresh();
  const t = await getTranslations("Admin.reviews.notices");
  return { status: "success", message: t("imported") };
}
