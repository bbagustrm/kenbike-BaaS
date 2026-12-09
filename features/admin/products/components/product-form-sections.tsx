"use client";

import { ClockIcon, CopyIcon, PackageIcon } from "lucide-react";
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
  const { control, register, setValue, formState } = useFormContext<ProductFormValues>();
  const slug = useWatch({ control, name: "slug" });
  // Tiptap reads its value only on mount, so a copied description needs a fresh editor.
  const [englishEditorKey, setEnglishEditorKey] = useState(0);
  const errors = formState.errors;

  return (
    <FormSection title="Informasi produk">
      <FieldGroup>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Field data-invalid={invalid(errors.name)}>
            <FieldLabel htmlFor="name">Nama produk (Indonesia)</FieldLabel>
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
            <FieldLabel htmlFor="nameEn">Nama produk (English)</FieldLabel>
            <Input id="nameEn" aria-invalid={invalid(errors.nameEn)} {...register("nameEn")} />
            <FieldDescription>
              Opsional. Jika kosong, halaman bahasa Inggris memakai nama Indonesia.
            </FieldDescription>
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
            <FieldDescription>URL: /products/{slug || "…"}</FieldDescription>
            <FieldError>{errors.slug?.message}</FieldError>
          </Field>
          <Field data-invalid={invalid(errors.categoryId)}>
            <FieldLabel htmlFor="categoryId">Kategori</FieldLabel>
            <NativeSelect
              id="categoryId"
              aria-invalid={invalid(errors.categoryId)}
              {...register("categoryId")}
            >
              <NativeSelectOption value="">Pilih kategori…</NativeSelectOption>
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
          <FieldLabel htmlFor="description">Deskripsi (Indonesia)</FieldLabel>
          <Controller
            control={control}
            name="descriptionDoc"
            render={({ field }) => (
              <RichTextEditor
                id="description"
                label="Deskripsi produk (Indonesia)"
                value={field.value}
                onChange={field.onChange}
                invalid={invalid(errors.descriptionDoc)}
              />
            )}
          />
          <FieldDescription>
            Gunakan heading & tabel untuk spesifikasi; gambar dan video YouTube bisa disisipkan.
          </FieldDescription>
          <FieldError>{errors.descriptionDoc?.message}</FieldError>
        </Field>
        <Field data-invalid={invalid(errors.descriptionDocEn)}>
          <div className="flex min-h-8 items-center justify-between gap-2">
            <FieldLabel htmlFor="descriptionEn">Deskripsi (English)</FieldLabel>
            <CopyDescriptionButton onCopied={() => setEnglishEditorKey((key) => key + 1)} />
          </div>
          <Controller
            control={control}
            name="descriptionDocEn"
            render={({ field }) => (
              <RichTextEditor
                key={englishEditorKey}
                id="descriptionEn"
                label="Deskripsi produk (English)"
                placeholder="Tulis deskripsi dalam bahasa Inggris…"
                value={field.value}
                onChange={field.onChange}
                invalid={invalid(errors.descriptionDocEn)}
              />
            )}
          />
          <FieldDescription>
            Opsional. Jika kosong, halaman bahasa Inggris memakai deskripsi Indonesia.
          </FieldDescription>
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
          <FieldLabel htmlFor="isActive">Tampilkan di toko</FieldLabel>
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
      Salin dari Indonesia
    </Button>
  );
}

const PACKAGE_FIELDS = [
  { name: "weightGram", label: "Berat (gram)", step: 50 },
  { name: "lengthCm", label: "Panjang (cm)", step: 1 },
  { name: "widthCm", label: "Lebar (cm)", step: 1 },
  { name: "heightCm", label: "Tinggi (cm)", step: 1 },
] as const;

export function PackagingSection() {
  const { register, formState } = useFormContext<ProductFormValues>();
  const errors = formState.errors;

  return (
    <FormSection
      title="Pengemasan"
      icon={PackageIcon}
      description={
        <>
          Berat dan ukuran paket <strong>setelah dikemas</strong>, berlaku untuk semua varian.
          Dipakai kurir untuk menghitung ongkos kirim (berat volumetrik P × L × T).
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PACKAGE_FIELDS.map((f) => (
          <Field key={f.name} data-invalid={invalid(errors[f.name])}>
            <FieldLabel htmlFor={f.name}>{f.label}</FieldLabel>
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
  const { control, register, formState } = useFormContext<ProductFormValues>();
  const isPreorder = useWatch({ control, name: "isPreorder" });
  const errors = formState.errors;

  return (
    <FormSection
      title="Pre-order"
      icon={ClockIcon}
      description="Untuk barang yang perlu dipesan/dirakit dulu. Ditampilkan ke pembeli sebagai estimasi waktu pengiriman."
    >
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
            <FieldLabel htmlFor="isPreorder">Jadikan produk pre-order</FieldLabel>
            <FieldDescription>
              Pembeli tetap membayar di muka dan stok tetap berkurang; bedanya pengiriman lebih lama
              dari biasanya.
            </FieldDescription>
          </FieldContent>
        </Field>
        {isPreorder && (
          <Field data-invalid={invalid(errors.preorderDays)} className="max-w-xs">
            <FieldLabel htmlFor="preorderDays">Estimasi siap dikirim (hari)</FieldLabel>
            <Input
              id="preorderDays"
              type="number"
              min={1}
              max={365}
              aria-invalid={invalid(errors.preorderDays)}
              {...register("preorderDays", { setValueAs: numberOrNull })}
            />
            <FieldDescription>
              Ditampilkan ke pembeli, mis. &quot;Pre-order · dikirim ±14 hari&quot;.
            </FieldDescription>
            <FieldError>{errors.preorderDays?.message}</FieldError>
          </Field>
        )}
      </FieldGroup>
    </FormSection>
  );
}
