"use client";

import type { ActionState } from "@/lib/action-state";
import { PRODUCT_IMAGE_BUCKET } from "@/lib/product-images";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_TYPES, validateImageFile } from "@/lib/uploads";
import type { ValidationT } from "@/lib/validation";

import { addProductImages } from "./image-actions";
import { MAX_PRODUCT_IMAGES, productImagePath } from "./images";

export const MAX_FILES_PER_UPLOAD = MAX_PRODUCT_IMAGES;

type UploadItem = File | { file: File; alt?: string; variantId?: string | null };

/**
 * Uploads photos from the browser straight to Storage (admin-only policy), then
 * records them via a Server Action. On failure, already-uploaded files are removed
 * so none are left without a DB row.
 */
export async function uploadProductImages(
  productId: string,
  items: UploadItem[],
  t: ValidationT,
): Promise<ActionState> {
  const list = items
    .slice(0, MAX_FILES_PER_UPLOAD)
    .map((item) => (item instanceof File ? { file: item } : item));
  const invalid = list.map((item) => validateImageFile(item.file, t)).filter(Boolean);
  if (invalid.length > 0) return { status: "error", message: invalid.join(" ") };

  const supabase = createClient();
  const uploaded: string[] = [];
  try {
    for (const { file } of list) {
      const ext = IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES];
      const path = productImagePath(productId, crypto.randomUUID(), ext);
      const { error } = await supabase.storage
        .from(PRODUCT_IMAGE_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) throw new Error(`${file.name}: ${error.message}`);
      uploaded.push(path);
    }
    return await addProductImages({
      productId,
      images: uploaded.map((path, i) => ({
        path,
        alt: list[i]?.alt?.trim() || undefined,
        variantId: list[i]?.variantId ?? null,
      })),
    });
  } catch (error) {
    if (uploaded.length > 0) await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove(uploaded);
    return {
      status: "error",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}
