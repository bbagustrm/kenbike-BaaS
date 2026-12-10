"use client";

import { ArrowLeftIcon, ArrowRightIcon, ImagePlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { IMAGE_TYPES, validateImageFile } from "@/lib/uploads";

import { MAX_FILES_PER_UPLOAD } from "../upload";

/** Not-yet-uploaded photo. `variantKey` = the variant's comboKey (no id yet). */
export type PendingImage = { file: File; alt: string; variantKey: string | null };

/**
 * Photo picker before the product exists. Files stay in browser memory and upload
 * after saving (the Storage path needs the product id). Mirrors ImageManager.
 */
export function PendingImages({
  images,
  onChange,
  variants,
}: {
  images: PendingImage[];
  onChange: (images: PendingImage[]) => void;
  variants: { key: string; label: string }[];
}) {
  const t = useTranslations("Admin.products.images");
  const tv = useTranslations("Validation");
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => images.map((img) => URL.createObjectURL(img.file)), [images]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const accepted: PendingImage[] = [];
    for (const file of Array.from(list)) {
      const error = validateImageFile(file, tv);
      if (error) toast.error(error);
      else accepted.push({ file, alt: "", variantKey: null });
    }
    const next = [...images, ...accepted];
    if (next.length > MAX_FILES_PER_UPLOAD) {
      toast.error(t("tooManyNew", { max: MAX_FILES_PER_UPLOAD }));
    }
    onChange(next.slice(0, MAX_FILES_PER_UPLOAD));
    if (inputRef.current) inputRef.current.value = "";
  };

  const move = (index: number, direction: -1 | 1) => {
    const next = [...images];
    const target = index + direction;
    [next[index], next[target]] = [next[target]!, next[index]!];
    onChange(next);
  };

  const patch = (index: number, value: Partial<PendingImage>) =>
    onChange(images.map((img, i) => (i === index ? { ...img, ...value } : img)));

  const variantKeys = new Set(variants.map((v) => v.key));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={Object.keys(IMAGE_TYPES).join(",")}
          multiple
          hidden
          onChange={(e) => add(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          disabled={images.length >= MAX_FILES_PER_UPLOAD}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlusIcon />
          {t("choose")}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t("pendingHint", { max: MAX_FILES_PER_UPLOAD })}
        </p>
      </div>

      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {images.map((img, index) => (
            <li
              key={`${img.file.name}-${img.file.lastModified}-${index}`}
              className="space-y-2 rounded-lg border p-3"
            >
              <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={previews[index]} alt="" className="size-full object-cover" />
                {index === 0 && <Badge className="absolute top-2 left-2">{t("main")}</Badge>}
              </div>
              <Input
                aria-label={t("alt")}
                placeholder={t("altPlaceholder")}
                maxLength={200}
                value={img.alt}
                onChange={(e) => patch(index, { alt: e.target.value })}
              />
              {variants.length > 1 && (
                <NativeSelect
                  aria-label={t("variant")}
                  value={img.variantKey && variantKeys.has(img.variantKey) ? img.variantKey : ""}
                  onChange={(e) => patch(index, { variantKey: e.target.value || null })}
                >
                  <NativeSelectOption value="">{t("allVariants")}</NativeSelectOption>
                  {variants.map((v) => (
                    <NativeSelectOption key={v.key} value={v.key}>
                      {v.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("moveLeft")}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowLeftIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("moveRight")}
                  disabled={index === images.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowRightIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="ml-auto"
                  aria-label={t("remove", { name: img.file.name })}
                  onClick={() => onChange(images.filter((_, i) => i !== index))}
                >
                  <XIcon />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
