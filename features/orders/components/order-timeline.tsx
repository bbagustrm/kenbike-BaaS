import { useLocale, useTranslations } from "next-intl";

import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { TimelineEntry } from "@/lib/order-status";
import { toneDotClass } from "./order-status-badge";

/** Order status history, newest first. */
export function OrderTimeline({ entries }: { entries: TimelineEntry[] }) {
  const t = useTranslations("OrderStatus.timeline");
  const locale = useLocale();
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }
  const latestFirst = [...entries].reverse();
  return (
    <ol className="relative space-y-5 border-l pl-6">
      {latestFirst.map((entry, i) => (
        <li key={`${entry.code}-${entry.at}`} className="relative">
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1.5 -left-[1.95rem] size-3 rounded-full ring-4 ring-background",
              i === 0 ? toneDotClass[entry.tone] : "bg-border",
            )}
          />
          <p className={cn("text-sm", i === 0 ? "font-medium" : "text-muted-foreground")}>
            {t(entry.code)}
          </p>
          <time className="text-xs text-muted-foreground" dateTime={entry.at}>
            {formatDateTime(entry.at, locale)}
          </time>
        </li>
      ))}
    </ol>
  );
}
