import { compressImage } from "@/lib/compress-image";
import { createClient } from "@/lib/supabase/client";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads";

import { REVIEW_PHOTO_TYPES, reviewPhotoPath } from "./schemas";
import { REVIEW_PHOTO_BUCKET } from "./types";

/**
 * Compresses and uploads review photos from the browser into the owner's folder.
 * Returns the stored paths, or the message for the first file that failed.
 */
export async function uploadReviewPhotos(
  photos: File[],
  ownerId: string,
): Promise<{ ok: true; paths: string[] } | { ok: false; message: string }> {
  const supabase = createClient();
  const paths: string[] = [];
  for (const original of photos) {
    const file = await compressImage(original);
    if (file.size > MAX_UPLOAD_BYTES)
      return { ok: false, message: `${original.name} terlalu besar.` };
    const ext = REVIEW_PHOTO_TYPES[file.type as keyof typeof REVIEW_PHOTO_TYPES];
    const path = reviewPhotoPath(ownerId, crypto.randomUUID(), ext);
    const { error } = await supabase.storage
      .from(REVIEW_PHOTO_BUCKET)
      .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
    if (error) return { ok: false, message: `Gagal mengunggah ${original.name}.` };
    paths.push(path);
  }
  return { ok: true, paths };
}
