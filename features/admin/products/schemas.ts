import { z } from "zod";

import {
  type DocNode,
  docToPlainText,
  isEmptyDoc,
  sanitizeDoc,
} from "@/features/rich-text/document";
import { publicEnv } from "@/lib/env/public";
import { SLUG_PATTERN } from "@/lib/slug";
import type { Json } from "@/types/database.types";

export const MAX_OPTIONS = 3;
export const MAX_VALUES_PER_OPTION = 30;
const MAX_VARIANTS = 100;

const int = (min: number, max: number, label: string) =>
  z
    .number({ error: `${label} wajib diisi` })
    .int({ error: `${label} harus bilangan bulat` })
    .min(min, { error: `${label} minimal ${min}` })
    .max(max, { error: `${label} terlalu besar` });

const variantFormSchema = z.object({
  /** Set for already-saved variants. */
  id: z.uuid().optional(),
  /** Option value per option name, e.g. { Warna: "Merah", Ukuran: "M" }. */
  options: z.record(z.string(), z.string()),
  sku: z
    .string()
    .trim()
    .min(1, { error: "SKU wajib diisi" })
    .max(50, { error: "SKU maksimal 50 karakter" })
    .regex(/^[A-Za-z0-9._-]+$/, { error: "SKU hanya huruf, angka, titik, - dan _" }),
  price: int(0, 10_000_000_000, "Harga"),
  /** Desired physical stock; initial stock for new variants. */
  stock: int(0, 100_000, "Stok"),
  /** Physical stock when the form loaded (existing variants); the delta becomes an adjustment. */
  stockOriginal: z.number().int().optional(),
  isActive: z.boolean(),
});

const optionFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Nama opsi wajib diisi" })
    .max(50, { error: "Nama opsi maksimal 50 karakter" }),
  values: z
    .array(z.string().trim().min(1).max(50))
    .min(1, { error: "Tambahkan minimal satu nilai" })
    .max(MAX_VALUES_PER_OPTION, { error: `Maksimal ${MAX_VALUES_PER_OPTION} nilai` })
    .refine((values) => new Set(values.map((v) => v.toLowerCase())).size === values.length, {
      error: "Nilai opsi tidak boleh ganda",
    }),
});

/** Rich text editor document (sanitized again in toRpcPayload). */
const docField = z.custom<DocNode | null>(
  (v) => v === null || (typeof v === "object" && !Array.isArray(v)),
  { error: "Deskripsi tidak valid" },
);

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Nama produk wajib diisi" })
      .max(200, { error: "Maksimal 200 karakter" }),
    /** Optional: while empty, the English storefront shows `name`. */
    nameEn: z.string().trim().max(200, { error: "Maksimal 200 karakter" }),
    slug: z
      .string()
      .trim()
      .min(1, { error: "Slug wajib diisi" })
      .max(150, { error: "Maksimal 150 karakter" })
      .regex(SLUG_PATTERN, { error: "Hanya huruf kecil, angka, dan tanda hubung" }),
    categoryId: z.uuid({ error: "Pilih kategori" }),
    descriptionDoc: docField,
    /** Optional: while empty, the English storefront shows `descriptionDoc`. */
    descriptionDocEn: docField,
    isActive: z.boolean(),
    isPreorder: z.boolean(),
    /** Days until ready to ship; required for pre-orders. */
    preorderDays: int(1, 365, "Estimasi hari").nullable(),
    /** Shipping parcel size, shared by all variants. */
    weightGram: int(1, 1_000_000, "Berat"),
    lengthCm: int(1, 1000, "Panjang"),
    widthCm: int(1, 1000, "Lebar"),
    heightCm: int(1, 1000, "Tinggi"),
    options: z.array(optionFormSchema).max(MAX_OPTIONS, { error: `Maksimal ${MAX_OPTIONS} opsi` }),
    variants: z
      .array(variantFormSchema)
      .min(1, { error: "Produk wajib punya minimal satu varian" })
      .max(MAX_VARIANTS, { error: `Maksimal ${MAX_VARIANTS} varian` }),
  })
  .superRefine((value, ctx) => {
    if (value.isPreorder && value.preorderDays === null) {
      ctx.addIssue({
        code: "custom",
        path: ["preorderDays"],
        message: "Isi estimasi hari pengiriman untuk pre-order",
      });
    }
    const names = value.options.map((o) => o.name.toLowerCase());
    names.forEach((name, i) => {
      if (names.indexOf(name) !== i) {
        ctx.addIssue({ code: "custom", path: ["options", i, "name"], message: "Nama opsi ganda" });
      }
    });
    const skus = value.variants.map((v) => v.sku.toLowerCase());
    skus.forEach((sku, i) => {
      if (skus.indexOf(sku) !== i) {
        ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "SKU ganda" });
      }
    });
    if (value.variants.every((v) => !v.isActive)) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Minimal satu varian harus aktif",
      });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;
export type VariantFormValues = z.infer<typeof variantFormSchema>;
export type OptionFormValues = z.infer<typeof optionFormSchema>;

/** Sanitized document plus its plain text (which feeds SEO and search); null when empty. */
function descriptionFields(value: DocNode | null) {
  // Keep only allowed nodes/attributes.
  const doc = sanitizeDoc(value, publicEnv.NEXT_PUBLIC_SUPABASE_URL);
  if (isEmptyDoc(doc)) return { text: null, doc: null };
  return { text: docToPlainText(doc) || null, doc: doc as unknown as Json };
}

/** Payload for the admin_create_product / admin_update_product RPCs. */
export function toRpcPayload(values: ProductFormValues) {
  const indonesian = descriptionFields(values.descriptionDoc);
  const english = descriptionFields(values.descriptionDocEn);
  return {
    category_id: values.categoryId,
    name: values.name,
    name_en: values.nameEn || null,
    slug: values.slug,
    description: indonesian.text,
    description_doc: indonesian.doc,
    description_en: english.text,
    description_doc_en: english.doc,
    is_active: values.isActive,
    is_preorder: values.isPreorder,
    preorder_days: values.isPreorder ? values.preorderDays : null,
    options: values.options.map((o) => ({ name: o.name, values: o.values })),
    variants: values.variants.map((v) => ({
      ...(v.id ? { id: v.id } : { initial_stock: v.stock }),
      sku: v.sku,
      price: v.price,
      // Apply the parcel size to every variant.
      weight_gram: values.weightGram,
      length_cm: values.lengthCm,
      width_cm: values.widthCm,
      height_cm: values.heightCm,
      is_active: v.isActive,
      options: v.options,
    })),
  };
}

/** Existing-variant stock changes from the form → stock adjustments (deltas, not absolutes). */
export function stockAdjustments(
  values: ProductFormValues,
): { variantId: string; delta: number }[] {
  return values.variants.flatMap((v) =>
    v.id && v.stockOriginal !== undefined && v.stock !== v.stockOriginal
      ? [{ variantId: v.id, delta: v.stock - v.stockOriginal }]
      : [],
  );
}
