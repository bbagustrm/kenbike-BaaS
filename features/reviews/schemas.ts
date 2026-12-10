import { z } from "zod";

import { IMAGE_TYPES } from "@/lib/uploads";
import type { ValidationT } from "@/lib/validation";

export const MAX_REVIEW_PHOTOS = 5;
export const MAX_REVIEW_LENGTH = 1000;
export const REVIEW_PHOTO_TYPES = IMAGE_TYPES;

/** Quick picks (multi-select) that fill the review text; texts in Reviews.quickText.*. */
export const QUICK_TEXT_KEYS = [
  "great",
  "genuine",
  "fastShipping",
  "safePacking",
  "fastResponse",
  "quality",
  "worthIt",
  "recommended",
] as const;

export const reviewSchema = (t: ValidationT) =>
  z.object({
    rating: z
      .number()
      .int()
      .min(1, { error: t("ratingRequired") })
      .max(5),
    body: z
      .string()
      .trim()
      .max(MAX_REVIEW_LENGTH, { error: t("reviewMax", { max: MAX_REVIEW_LENGTH }) }),
    photoPaths: z.array(z.string().max(300)).max(MAX_REVIEW_PHOTOS),
  });

/** Review photo path: `{userId}/{uuid}.{ext}` (Storage policy and RPC check the folder). */
export function reviewPhotoPath(userId: string, id: string, ext: string): string {
  return `${userId}/${id}.${ext}`;
}

export function isOwnReviewPhotoPath(userId: string, path: string): boolean {
  return new RegExp(`^${userId}/[0-9a-f-]{36}\\.(jpg|png|webp)$`).test(path);
}

/** A quick text counts as selected when its phrase is in the review text. */
export function hasQuickText(body: string, text: string): boolean {
  return body.includes(text);
}

/** Appends (space-separated) or removes a quick text from the review text. */
export function toggleQuickText(body: string, text: string): string {
  const next = hasQuickText(body, text) ? body.replace(text, " ") : `${body} ${text}`;
  return next.replace(/ {2,}/g, " ").trim();
}
