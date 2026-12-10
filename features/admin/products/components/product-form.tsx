"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { type Control, FormProvider, type UseFormReturn, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import type { ActionState } from "@/lib/action-state";

import { saveProduct } from "../actions";
import { type OptionFormValues, type ProductFormValues, productFormSchema } from "../schemas";
import { uploadProductImages } from "../upload";
import {
  buildVariantRows,
  comboKey,
  comboLabel,
  skuBaseFromSlug,
  suggestSku,
} from "../variant-matrix";
import { OptionsEditor } from "./options-editor";
import { type PendingImage, PendingImages } from "./pending-images";
import {
  FormSection,
  PackagingSection,
  PreorderSection,
  ProductInfoSection,
} from "./product-form-sections";
import { VariantMatrix } from "./variant-matrix";

const NEW_VARIANT_DEFAULTS = { price: 0, stock: 0 };

const EMPTY: ProductFormValues = {
  name: "",
  nameEn: "",
  slug: "",
  categoryId: "",
  descriptionDoc: null,
  descriptionDocEn: null,
  isActive: true,
  isPreorder: false,
  preorderDays: null,
  // Packaging is left empty on purpose: the admin must enter real parcel dimensions.
  weightGram: undefined as unknown as number,
  lengthCm: undefined as unknown as number,
  widthCm: undefined as unknown as number,
  heightCm: undefined as unknown as number,
  options: [],
  variants: [],
};

/** Complete options (name and values); others are ignored by the matrix. */
const completeOptions = (options: OptionFormValues[] | undefined) =>
  (options ?? []).filter((o) => o.name.trim() && o.values.length > 0);

type ProductFormProps = {
  productId: string | null;
  initial?: ProductFormValues;
  categories: { id: string; label: string }[];
};

export function ProductForm({ productId, initial, categories }: ProductFormProps) {
  const router = useRouter();
  const t = useTranslations("Admin.products");
  const tCommon = useTranslations("Common");
  const tv = useTranslations("Validation");
  const schema = useMemo(() => productFormSchema(tv), [tv]);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<ActionState | null>(null);
  // New-product photos stay in the browser and upload after the product is created.
  const [newImages, setNewImages] = useState<PendingImage[]>([]);
  // Auto slug from name for new products only, until edited manually.
  const [slugEdited, setSlugEdited] = useState(Boolean(productId));

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial ?? EMPTY,
    mode: "onTouched",
  });
  useVariantRowsSync(form);
  const variantChoices = useVariantChoices(form.control);

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await saveProduct(productId, values);
      if (result.status === "error" && !result.productId) {
        setFormError(result);
        toast.error(result.message ?? t("form.saveFailed"));
        return;
      }
      if (result.status === "error") toast.error(result.message);
      else toast.success(result.message);

      if (!result.productId) return;
      if (productId) {
        form.reset(values);
        // Some stock updates failed: stay on the form so the admin can review and retry.
        if (result.status === "success") router.push("/admin/products");
        return;
      }
      if (newImages.length > 0) {
        // Photos link to variants by SKU (new variant ids exist only after creation).
        const valid = completeOptions(values.options);
        const skuByKey = new Map(
          values.variants.map((v) => [comboKey(valid, v.options), v.sku.toLowerCase()]),
        );
        const upload = await uploadProductImages(
          result.productId,
          newImages.map((img) => ({
            file: img.file,
            alt: img.alt,
            variantId: img.variantKey
              ? (result.variantIds?.[skuByKey.get(img.variantKey) ?? ""] ?? null)
              : null,
          })),
          tv,
        );
        if (upload.status === "error") {
          toast.error(t("form.photosUploadFailed", { reason: upload.message ?? "" }));
        }
      }
      // The page stays alive in the router cache (Activity); reset it so the next
      // "Add product" starts with a fresh form.
      form.reset(EMPTY);
      setNewImages([]);
      setSlugEdited(false);
      router.push("/admin/products");
    });
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {formError && <FormAlert state={formError} />}

        <ProductInfoSection
          categories={categories}
          autoSlug={!slugEdited}
          onSlugEdited={() => setSlugEdited(true)}
        />

        {!productId && (
          <FormSection title={t("photos")} description={t("photosDescription")}>
            <PendingImages images={newImages} onChange={setNewImages} variants={variantChoices} />
          </FormSection>
        )}

        <PackagingSection />

        <FormSection title={t("form.optionsTitle")} description={t("form.optionsDescription")}>
          <OptionsEditor />
        </FormSection>

        <FormSection title={t("form.variantsTitle")} description={t("form.variantsDescription")}>
          <VariantMatrix />
        </FormSection>

        <PreorderSection />

        <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>
            {tCommon("cancel")}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {productId ? t("form.saveChanges") : t("form.create")}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

/** Rebuilds the variant matrix when options change (existing rows are kept). */
function useVariantRowsSync({ control, getValues, setValue }: UseFormReturn<ProductFormValues>) {
  const options = useWatch({ control, name: "options" });
  const slug = useWatch({ control, name: "slug" });
  // Auto-generated SKUs (not typed by the admin) follow slug/option changes, e.g. a
  // first row created while the slug was still empty ("KB").
  const autoSkus = useRef(new Set<string>());

  useEffect(() => {
    const current = getValues("variants");
    const base = skuBaseFromSlug(slug ?? "");
    const valid = completeOptions(options);
    const typed = new Set(current.map((r) => r.sku));
    const next = buildVariantRows(options ?? [], current, base, NEW_VARIANT_DEFAULTS).map((row) => {
      // New row (SKU suggested by buildVariantRows) or a previous auto SKU.
      const auto = !typed.has(row.sku) || autoSkus.current.has(row.sku);
      if (row.id || !auto) return row;
      const sku = suggestSku(base, valid, row.options);
      autoSkus.current.add(sku);
      return { ...row, sku };
    });
    const keys = (rows: typeof current) => rows.map((r) => comboKey(valid, r.options)).join(",");
    const same =
      next.length === current.length &&
      keys(next) === keys(current) &&
      next.every(
        (row, i) =>
          row.sku === current[i]?.sku &&
          JSON.stringify(row.options) === JSON.stringify(current[i]?.options),
      );
    if (!same) setValue("variants", next, { shouldDirty: true });
  }, [options, slug, getValues, setValue]);
}

/** "Photo for variant" choices on new products, keyed by option combination. */
function useVariantChoices(control: Control<ProductFormValues>) {
  const options = useWatch({ control, name: "options" });
  const variants = useWatch({ control, name: "variants" });
  return useMemo(() => {
    const valid = completeOptions(options);
    return (variants ?? []).map((row) => ({
      key: comboKey(valid, row.options),
      label: comboLabel(valid, row.options),
    }));
  }, [options, variants]);
}
