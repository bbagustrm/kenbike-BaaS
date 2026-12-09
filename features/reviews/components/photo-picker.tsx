"use client";

import { ImagePlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { MAX_REVIEW_PHOTOS, REVIEW_PHOTO_TYPES } from "../schemas";

/** Review photos picked locally: thumbnails with remove buttons and an add tile. */
export function PhotoPicker({
  photos,
  onChange,
  disabled = false,
}: {
  photos: File[];
  onChange: (photos: File[]) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("ReviewForm");
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  function add(list: FileList | null) {
    const picked = Array.from(list ?? []);
    if (picked.some((f) => !(f.type in REVIEW_PHOTO_TYPES))) {
      return void toast.error(t("photoType"));
    }
    if (photos.length + picked.length > MAX_REVIEW_PHOTOS) {
      return void toast.error(t("photoMax", { max: MAX_REVIEW_PHOTOS }));
    }
    onChange([...photos, ...picked]);
  }

  return (
    <div className="flex flex-wrap gap-2">
      {previews.map((url, i) => (
        <div key={url} className="relative">
          {/* Local blob preview before upload. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="size-16 rounded-lg border object-cover" />
          <button
            type="button"
            aria-label={t("removePhoto", { index: i + 1 })}
            disabled={disabled}
            onClick={() => onChange(photos.filter((_, j) => j !== i))}
            className="absolute -top-1.5 -right-1.5 rounded-full bg-foreground p-0.5 text-background"
          >
            <XIcon className="size-3" />
          </button>
        </div>
      ))}
      {photos.length < MAX_REVIEW_PHOTOS && (
        <label
          className={cn(
            "flex size-16 cursor-pointer items-center justify-center rounded-lg border border-dashed text-muted-foreground hover:bg-muted",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <ImagePlusIcon className="size-5" />
          <span className="sr-only">{t("addPhoto")}</span>
          <input
            type="file"
            accept={Object.keys(REVIEW_PHOTO_TYPES).join(",")}
            multiple
            className="sr-only"
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}
    </div>
  );
}
