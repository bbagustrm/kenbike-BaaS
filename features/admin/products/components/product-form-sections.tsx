"use client";

import { ClockIcon, CopyIcon, PackageIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { RichTextEditor } from "@/features/rich-text/components/rich-text-editor";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { isEmptyDoc } from "@/features/rich-text/document";
import { slugify } from "@/lib/slug";

import type { ProductFormValues } from "../schemas";

/** Card for one product form section. */
export function FormSection({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {Icon && <Icon className="size-4" aria-hidden="true" />}
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const invalid = (error: unknown) => (error ? true : undefined);

export function ProductInfoSection({
  categories,
  autoSlug,
  onSlugEdited,
}: {
  categories: { id: string; label: string }[];
  /** Slug follows the name (new products, until edited manually). */
  autoSlug: boolean;
  onSlugEdited: () => void;
}) {
  const t = useTranslations("Admin.products");
  const { control, register, setValue, formState } = useFormContext<ProductFormValues>();
  const slug = useWatch({ control, name: "slug" });
  // Tiptap reads its value only on mount, so a copied description needs a fresh editor.
  const [englishEditorKey, setEnglishEditorKey] = useState(0);
  const errors = formState.errors;

  return (
    <FormSection title={t("form.info")}>
      <FieldGroup>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Field data-invalid={invalid(errors.name)}>
            <FieldLabel htmlFor="name">{t("form.nameId")}</FieldLabel>
            <Input
              id="name"
              aria-invalid={invalid(errors.name)}
              {...register("name", {
                onChange: (e) => {
                  if (autoSlug) {
                    setValue("slug", slugify(e.target.value, 150), { shouldValidate: true });
                  }
                },
              })}
            />
            <FieldError>{errors.name?.message}</FieldError>
          </Field>
          <Field data-invalid={invalid(errors.nameEn)}>
            <FieldLabel htmlFor="nameEn">{t("form.nameEn")}</FieldLabel>
            <Input id="nameEn" aria-invalid={invalid(errors.nameEn)} {...register("nameEn")} />
            <FieldDescription>{t("form.nameEnHint")}</FieldDescription>
            <FieldError>{errors.nameEn?.message}</FieldError>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={invalid(errors.slug)}>
            <FieldLabel htmlFor="slug">Slug</FieldLabel>
            <Input
              id="slug"
              className="font-mono"
              aria-invalid={invalid(errors.slug)}
              {...register("slug", { onChange: onSlugEdited })}
            />
            <FieldDescription>{t("form.slugUrl", { slug: slug || "…" })}</FieldDescription>
            <FieldError>{errors.slug?.message}</FieldError>
          </Field>
          <Field data-invalid={invalid(errors.categoryId)}>
            <FieldLabel htmlFor="categoryId">{t("category")}</FieldLabel>
            <NativeSelect
              id="categoryId"
              aria-invalid={invalid(errors.categoryId)}
              {...register("categoryId")}
            >
              <NativeSelectOption value="">{t("form.chooseCategory")}</NativeSelectOption>
              {categories.map((c) => (
                <NativeSelectOption key={c.id} value={c.id}>
                  {c.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldError>{errors.categoryId?.message}</FieldError>
          </Field>
        </div>
        <Field data-invalid={invalid(errors.descriptionDoc)}>
          <FieldLabel htmlFor="description">{t("form.descriptionId")}</FieldLabel>
          <Controller
            control={control}
            name="descriptionDoc"
            render={({ field }) => (
              <RichTextEditor
                id="description"
                label={t("form.descriptionIdLabel")}
                value={field.value}
                onChange={field.onChange}
                invalid={invalid(errors.descriptionDoc)}
              />
            )}
          />
          <FieldDescription>{t("form.descriptionHint")}</FieldDescription>
          <FieldError>{errors.descriptionDoc?.message}</FieldError>
        </Field>
        <Field data-invalid={invalid(errors.descriptionDocEn)}>
          <div className="flex min-h-8 items-center justify-between gap-2">
            <FieldLabel htmlFor="descriptionEn">{t("form.descriptionEn")}</FieldLabel>
            <CopyDescriptionButton onCopied={() => setEnglishEditorKey((key) => key + 1)} />
          </div>
          <Controller
            control={control}
            name="descriptionDocEn"
            render={({ field }) => (
              <RichTextEditor
                key={englishEditorKey}
                id="descriptionEn"
                label={t("form.descriptionEnLabel")}
                placeholder={t("form.descriptionEnPlaceholder")}
                value={field.value}
                onChange={field.onChange}
                invalid={invalid(errors.descriptionDocEn)}
              />
            )}
          />
          <FieldDescription>{t("form.descriptionEnHint")}</FieldDescription>
          <FieldError>{errors.descriptionDocEn?.message}</FieldError>
        </Field>
        <Field orientation="horizontal">
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          <FieldLabel htmlFor="isActive">{t("form.showInStore")}</FieldLabel>
        </Field>
      </FieldGroup>
    </FormSection>
  );
}

/**
 * Starts the English description from the Indonesian one (tables, images, videos), so
 * only the text needs translating. Shown only while the English description is empty.
 */
function CopyDescriptionButton({ onCopied }: { onCopied: () => void }) {
  const t = useTranslations("Admin.products.form");
  const { control, setValue } = useFormContext<ProductFormValues>();
  const [indonesian, english] = useWatch({
    control,
    name: ["descriptionDoc", "descriptionDocEn"],
  });
  if (isEmptyDoc(indonesian) || !isEmptyDoc(english)) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => {
        setValue("descriptionDocEn", structuredClone(indonesian), { shouldDirty: true });
        onCopied();
      }}
    >
      <CopyIcon />
      {t("copyFromId")}
    </Button>
  );
}

/** `name` is both the form field and its label key in Admin.products.form. */
const PACKAGE_FIELDS = [
  { name: "weightGram", step: 50 },
  { name: "lengthCm", step: 1 },
  { name: "widthCm", step: 1 },
  { name: "heightCm", step: 1 },
] as const;

export function PackagingSection() {
  const t = useTranslations("Admin.products.form");
  const { register, formState } = useFormContext<ProductFormValues>();
  const errors = formState.errors;

  return (
    <FormSection
      title={t("packaging")}
      icon={PackageIcon}
      description={t.rich("packagingDescription", {
        b: (chunks) => <strong>{chunks}</strong>,
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PACKAGE_FIELDS.map((f) => (
          <Field key={f.name} data-invalid={invalid(errors[f.name])}>
            <FieldLabel htmlFor={f.name}>{t(f.name)}</FieldLabel>
            <Input
              id={f.name}
              type="number"
              min={1}
              step={f.step}
              aria-invalid={invalid(errors[f.name])}
              {...register(f.name, { valueAsNumber: true })}
            />
            <FieldError>{errors[f.name]?.message}</FieldError>
          </Field>
        ))}
      </div>
    </FormSection>
  );
}

/** Number from a number input; empty → null (optional fields). */
const numberOrNull = (v: unknown) => (v === "" || v === null ? null : Number(v));

export function PreorderSection() {
  const t = useTranslations("Admin.products.form");
  const { control, register, formState } = useFormContext<ProductFormValues>();
  const isPreorder = useWatch({ control, name: "isPreorder" });
  const errors = formState.errors;

  return (
    <FormSection title={t("preorder")} icon={ClockIcon} description={t("preorderDescription")}>
      <FieldGroup>
        <Field orientation="horizontal">
          <Controller
            control={control}
            name="isPreorder"
            render={({ field }) => (
              <Switch id="isPreorder" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          <FieldContent>
            <FieldLabel htmlFor="isPreorder">{t("isPreorder")}</FieldLabel>
            <FieldDescription>{t("isPreorderHint")}</FieldDescription>
          </FieldContent>
        </Field>
        {isPreorder && (
          <Field data-invalid={invalid(errors.preorderDays)} className="max-w-xs">
            <FieldLabel htmlFor="preorderDays">{t("preorderDays")}</FieldLabel>
            <Input
              id="preorderDays"
              type="number"
              min={1}
              max={365}
              aria-invalid={invalid(errors.preorderDays)}
              {...register("preorderDays", { setValueAs: numberOrNull })}
            />
            <FieldDescription>{t("preorderDaysHint")}</FieldDescription>
            <FieldError>{errors.preorderDays?.message}</FieldError>
          </Field>
        )}
      </FieldGroup>
    </FormSection>
  );
}
