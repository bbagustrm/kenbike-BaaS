"use server";

import { refresh, updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { ActionState } from "@/lib/action-state";
import { dbErrorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import { assertAdminAction } from "../guard";
import { PRODUCT_IMAGE_BUCKET } from "@/lib/product-images";

import { isProductImagePath, MAX_PRODUCT_IMAGES } from "./images";

/** No FK ties product_images.variant_id to the same product, so check it here. */
async function variantsBelongTo(productId: string, variantIds: (string | null | undefined)[]) {
  const ids = [...new Set(variantIds.filter((id): id is string => Boolean(id)))];
  if (ids.length === 0) return true;
  const supabase = await createClient();
  const { count } = await supabase
    .from("product_variants")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId)
    .in("id", ids);
  return count === ids.length;
}

async function invalidate(productId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("slug").eq("id", productId).maybeSingle();
  updateTag("products");
  if (data?.slug) updateTag(`product:${data.slug}`);
  refresh();
}

const addSchema = z.object({
  productId: z.uuid(),
  images: z
    .array(
      z.object({
        path: z.string(),
        alt: z.string().trim().max(200).optional(),
        variantId: z.uuid().nullable().optional(),
      }),
    )
    .min(1)
    .max(MAX_PRODUCT_IMAGES),
});

/** Records images the browser already uploaded to Storage. */
export async function addProductImages(input: unknown): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const t = await getTranslations("Admin.products.notices");

  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: t("imageDataInvalid") };
  const { productId, images } = parsed.data;
  if (!images.every((img) => isProductImagePath(img.path, productId))) {
    return { status: "error", message: t("imagePathInvalid") };
  }
  if (
    !(await variantsBelongTo(
      productId,
      images.map((img) => img.variantId),
    ))
  ) {
    return { status: "error", message: t("variantInvalid") };
  }

  const supabase = await createClient();
  const { count: existing } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);
  if ((existing ?? 0) + images.length > MAX_PRODUCT_IMAGES) {
    await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove(images.map((img) => img.path));
    return {
      status: "error",
      message: t("imageLimit", { max: MAX_PRODUCT_IMAGES, existing: existing ?? 0 }),
    };
  }
  const { data: last } = await supabase
    .from("product_images")
    .select("sort_order")
    .eq("product_id", productId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.sort_order ?? -1) + 1;

  const { error } = await supabase.from("product_images").insert(
    images.map((img, i) => ({
      product_id: productId,
      storage_path: img.path,
      alt_text: img.alt || null,
      variant_id: img.variantId ?? null,
      sort_order: start + i,
    })),
  );
  if (error) {
    // Don't leave orphaned files in Storage.
    await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove(images.map((img) => img.path));
    return { status: "error", message: await dbErrorMessage(error) };
  }

  await invalidate(productId);
  return { status: "success", message: t("imagesAdded", { count: images.length }) };
}

const updateSchema = z.object({
  id: z.uuid(),
  alt: z.string().trim().max(200).nullable().optional(),
  variantId: z.uuid().nullable().optional(),
});

export async function updateProductImage(input: unknown): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const t = await getTranslations("Admin.products.notices");

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: t("dataInvalid") };
  const { id, alt, variantId } = parsed.data;

  const supabase = await createClient();
  if (variantId) {
    const { data: image } = await supabase
      .from("product_images")
      .select("product_id")
      .eq("id", id)
      .maybeSingle();
    if (!image) return { status: "error", message: t("imageNotFound") };
    if (!(await variantsBelongTo(image.product_id, [variantId]))) {
      return { status: "error", message: t("variantInvalid") };
    }
  }
  const patch: { alt_text?: string | null; variant_id?: string | null } = {};
  if (alt !== undefined) patch.alt_text = alt || null;
  if (variantId !== undefined) patch.variant_id = variantId;

  const { data, error } = await supabase
    .from("product_images")
    .update(patch)
    .eq("id", id)
    .select("product_id")
    .maybeSingle();
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (!data) return { status: "error", message: t("imageNotFound") };

  await invalidate(data.product_id);
  return { status: "success", message: t("imageUpdated") };
}

const reorderSchema = z.object({ productId: z.uuid(), ids: z.array(z.uuid()).min(1).max(50) });

export async function reorderProductImages(input: unknown): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const t = await getTranslations("Admin.products.notices");

  const parsed = reorderSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: t("dataInvalid") };
  const { productId, ids } = parsed.data;

  const supabase = await createClient();
  const results = await Promise.all(
    ids.map((id, index) =>
      supabase
        .from("product_images")
        .update({ sort_order: index })
        .eq("id", id)
        .eq("product_id", productId),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return { status: "error", message: await dbErrorMessage(failed.error) };

  await invalidate(productId);
  return { status: "success", message: t("imagesReordered") };
}

export async function deleteProductImage(id: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const t = await getTranslations("Admin.products.notices");
  if (!z.uuid().safeParse(id).success) return { status: "error", message: t("dataInvalid") };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_images")
    .delete()
    .eq("id", id)
    .select("product_id, storage_path")
    .maybeSingle();
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (!data) return { status: "error", message: t("imageNotFound") };

  // The row is gone; a failed file delete only leaves an orphan.
  await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([data.storage_path]);

  await invalidate(data.product_id);
  return { status: "success", message: t("imageDeleted") };
}
