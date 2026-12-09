import { StarIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Read-only 0–5 stars (fractions allowed, e.g. 4.5). */
export function RatingStars({
  value,
  className,
  size = "sm",
}: {
  value: number;
  className?: string;
  size?: "xs" | "sm" | "md";
}) {
  const t = useTranslations("RatingStars");
  const locale = useLocale();
  const box = size === "xs" ? "size-3" : size === "md" ? "size-5" : "size-4";
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={t("label", {
        rating: formatNumber(value, locale, { maximumFractionDigits: 1 }),
      })}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(1, value - (star - 1)));
        return (
          <span key={star} className={cn("relative", box)} aria-hidden="true">
            <StarIcon className={cn("absolute inset-0 text-muted-foreground/40", box)} />
            {fill > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <StarIcon className={cn("fill-amber-400 text-amber-400", box)} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Average rating with one decimal: "4,5" in Indonesian, "4.5" in English. */
export function formatRating(value: number, locale: Locale = "id"): string {
  return formatNumber(value, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
