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
export function validateImageFile(file: File): string | null {
  if (!(file.type in IMAGE_TYPES)) return `${file.name}: format harus JPG, PNG, atau WebP.`;
  if (file.size > MAX_UPLOAD_BYTES) return `${file.name}: ukuran maksimal 5 MB.`;
  return null;
}
