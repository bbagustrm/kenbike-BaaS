import type { Messages } from "next-intl";
import { z } from "zod";

import {
  type DocNode,
  docToPlainText,
  isEmptyDoc,
  sanitizeDoc,
} from "@/features/rich-text/document";
import { publicEnv } from "@/lib/env/public";
import { SLUG_PATTERN } from "@/lib/slug";
import type { ValidationT } from "@/lib/validation";
import type { Json } from "@/types/database.types";

export const MAX_OPTIONS = 3;
export const MAX_VALUES_PER_OPTION = 30;
const MAX_VARIANTS = 100;

/** Validation.fields key naming the number field in its messages. */
type NumberField = keyof Messages["Validation"]["fields"];

const int = (t: ValidationT, min: number, max: number, field: NumberField) => {
  const label = t(`fields.${field}`);
  return z
    .number({ error: t("numberRequired", { field: label }) })
    .int({ error: t("numberInteger", { field: label }) })
    .min(min, { error: t("numberMin", { field: label, min }) })
    .max(max, { error: t("numberTooLarge", { field: label }) });
};

const variantFormSchema = (t: ValidationT) =>
  z.object({
    /** Set for already-saved variants. */
    id: z.uuid().optional(),
    /** Option value per option name, e.g. { Warna: "Merah", Ukuran: "M" }. */
    options: z.record(z.string(), z.string()),
    sku: z
      .string()
      .trim()
      .min(1, { error: t("skuRequired") })
      .max(50, { error: t("skuMax", { max: 50 }) })
      .regex(/^[A-Za-z0-9._-]+$/, { error: t("skuPattern") }),
    price: int(t, 0, 10_000_000_000, "price"),
    /** Desired physical stock; initial stock for new variants. */
    stock: int(t, 0, 100_000, "stock"),
    /** Physical stock when the form loaded (existing variants); the delta becomes an adjustment. */
    stockOriginal: z.number().int().optional(),
    isActive: z.boolean(),
  });

const optionFormSchema = (t: ValidationT) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, { error: t("optionNameRequired") })
      .max(50, { error: t("optionNameMax", { max: 50 }) }),
    values: z
      .array(z.string().trim().min(1).max(50))
      .min(1, { error: t("optionValuesMin") })
      .max(MAX_VALUES_PER_OPTION, { error: t("optionValuesMax", { max: MAX_VALUES_PER_OPTION }) })
      .refine((values) => new Set(values.map((v) => v.toLowerCase())).size === values.length, {
        error: t("optionValuesDuplicate"),
      }),
  });

/** Rich text editor document (sanitized again in toRpcPayload). */
const docField = (t: ValidationT) =>
  z.custom<DocNode | null>((v) => v === null || (typeof v === "object" && !Array.isArray(v)), {
    error: t("descriptionInvalid"),
  });

export const productFormSchema = (t: ValidationT) =>
  z
    .object({
      name: z
        .string()
        .trim()
        .min(1, { error: t("productNameRequired") })
        .max(200, { error: t("maxChars", { max: 200 }) }),
      /** Optional: while empty, the English storefront shows `name`. */
      nameEn: z
        .string()
        .trim()
        .max(200, { error: t("maxChars", { max: 200 }) }),
      slug: z
        .string()
        .trim()
        .min(1, { error: t("slugRequired") })
        .max(150, { error: t("maxChars", { max: 150 }) })
        .regex(SLUG_PATTERN, { error: t("slugPattern") }),
      categoryId: z.uuid({ error: t("categoryRequired") }),
      descriptionDoc: docField(t),
      /** Optional: while empty, the English storefront shows `descriptionDoc`. */
      descriptionDocEn: docField(t),
      isActive: z.boolean(),
      isPreorder: z.boolean(),
      /** Days until ready to ship; required for pre-orders. */
      preorderDays: int(t, 1, 365, "preorderDays").nullable(),
      /** Shipping parcel size, shared by all variants. */
      weightGram: int(t, 1, 1_000_000, "weight"),
      lengthCm: int(t, 1, 1000, "length"),
      widthCm: int(t, 1, 1000, "width"),
      heightCm: int(t, 1, 1000, "height"),
      options: z
        .array(optionFormSchema(t))
        .max(MAX_OPTIONS, { error: t("optionsMax", { max: MAX_OPTIONS }) }),
      variants: z
        .array(variantFormSchema(t))
        .min(1, { error: t("variantsMin") })
        .max(MAX_VARIANTS, { error: t("variantsMax", { max: MAX_VARIANTS }) }),
    })
    .superRefine((value, ctx) => {
      if (value.isPreorder && value.preorderDays === null) {
        ctx.addIssue({
          code: "custom",
          path: ["preorderDays"],
          message: t("preorderDaysRequired"),
        });
      }
      const names = value.options.map((o) => o.name.toLowerCase());
      names.forEach((name, i) => {
        if (names.indexOf(name) !== i) {
          ctx.addIssue({
            code: "custom",
            path: ["options", i, "name"],
            message: t("optionNameDuplicate"),
          });
        }
      });
      const skus = value.variants.map((v) => v.sku.toLowerCase());
      skus.forEach((sku, i) => {
        if (skus.indexOf(sku) !== i) {
          ctx.addIssue({
            code: "custom",
            path: ["variants", i, "sku"],
            message: t("skuDuplicate"),
          });
        }
      });
      if (value.variants.every((v) => !v.isActive)) {
        ctx.addIssue({
          code: "custom",
          path: ["variants"],
          message: t("variantActiveRequired"),
        });
      }
    });

export type ProductFormValues = z.infer<ReturnType<typeof productFormSchema>>;
export type VariantFormValues = z.infer<ReturnType<typeof variantFormSchema>>;
export type OptionFormValues = z.infer<ReturnType<typeof optionFormSchema>>;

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
