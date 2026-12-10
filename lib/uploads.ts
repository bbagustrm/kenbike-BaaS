import type { ValidationT } from "./validation";

/** Every Storage bucket accepts files up to 5 MB (see the bucket settings in the migrations). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Accepted image types and the extension each is stored under. */
export const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

/** Images plus PDF, for buckets that take documents (chat attachments, refund proofs). */
export const IMAGE_OR_PDF_TYPES = { ...IMAGE_TYPES, "application/pdf": "pdf" } as const;

/** Client-side image check before upload; the bucket enforces the same rules. */
export function validateImageFile(file: File, t: ValidationT): string | null {
  if (!(file.type in IMAGE_TYPES)) return t("imageType", { name: file.name });
  if (file.size > MAX_UPLOAD_BYTES) {
    return t("imageSize", { name: file.name, mb: MAX_UPLOAD_BYTES / 1024 / 1024 });
  }
  return null;
}
