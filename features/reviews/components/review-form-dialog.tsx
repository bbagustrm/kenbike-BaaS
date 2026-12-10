"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { submitOrderReview } from "../actions";
import {
  MAX_REVIEW_LENGTH,
  MAX_REVIEW_PHOTOS,
  QUICK_TEXT_KEYS,
  hasQuickText,
  toggleQuickText,
} from "../schemas";
import { uploadReviewPhotos } from "../upload";
import { PhotoPicker } from "./photo-picker";
import { StarInput } from "./star-input";

export type ReviewableOrder = {
  orderId: string;
  orderNumber: string;
  items: { name: string; variant: string | null; image: string | null; quantity: number }[];
};

/** Review form for one order: stars (required), quick text, text, photos (≤ 5). */
export function ReviewFormDialog({
  order,
  userId,
  open,
  onOpenChange,
  onSubmitted,
}: {
  order: ReviewableOrder;
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted?: () => void;
}) {
  const t = useTranslations("ReviewForm");
  const id = useId();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (rating === 0) return void toast.error(t("ratingRequired"));
    startTransition(async () => {
      const upload = await uploadReviewPhotos(photos, userId);
      if (!upload.ok) {
        const key = upload.error === "tooLarge" ? "fileTooLarge" : "uploadFailed";
        return void toast.error(t(key, { name: upload.name }));
      }

      const result = await submitOrderReview(order.orderId, {
        rating,
        body,
        photoPaths: upload.paths,
      });
      if (result.status === "error") return void toast.error(result.message);
      toast.success(result.message);
      onOpenChange(false);
      onSubmitted?.();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t.rich("description", {
              orderNumber: order.orderNumber,
              mono: (chunks) => <span className="font-mono">{chunks}</span>,
            })}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {order.items.map((item, i) => (
            <li key={`${item.name}-${i}`} className="flex items-center gap-3 text-sm">
              <ProductImage
                path={item.image}
                alt={item.name}
                sizes="40px"
                className="size-10 shrink-0"
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[item.variant, `${item.quantity}×`].filter(Boolean).join(" · ")}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <StarInput value={rating} onChange={setRating} disabled={pending} />

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("quickPicks")}>
            {QUICK_TEXT_KEYS.map((key) => {
              const text = t(`quickText.${key}`);
              const active = hasQuickText(body, text);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  disabled={pending}
                  onClick={() =>
                    setBody((b) => toggleQuickText(b, text).slice(0, MAX_REVIEW_LENGTH))
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                  )}
                >
                  {text}
                </button>
              );
            })}
          </div>
          <Textarea
            id={`${id}-body`}
            aria-label={t("bodyLabel")}
            placeholder={t("bodyPlaceholder")}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={MAX_REVIEW_LENGTH}
            rows={3}
            disabled={pending}
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">
            {t("photos")}{" "}
            <span className="font-normal text-muted-foreground">
              {t("photosHint", { max: MAX_REVIEW_PHOTOS })}
            </span>
          </p>
          <PhotoPicker photos={photos} onChange={setPhotos} disabled={pending} />
        </div>

        <DialogFooter>
          <Button disabled={pending || rating === 0} onClick={submit} className="w-full sm:w-auto">
            {pending && <Spinner />}
            {t("submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
