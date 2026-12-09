"use client";

import { useEffect, useRef } from "react";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Two-pane admin view: a compact list on the left (scrolls with the page) and the
 * selected item on the right, pinned in place on large screens. On phones the detail
 * comes first and is scrolled into view when an item is picked.
 */
export function MasterDetail({
  list,
  detail,
  selectedId,
}: {
  list: React.ReactNode;
  detail: React.ReactNode;
  selectedId: string | null;
}) {
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedId && !window.matchMedia("(min-width: 1024px)").matches) {
      detailRef.current?.scrollIntoView({ block: "start" });
    }
  }, [selectedId]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
      <div className="order-2 min-w-0 lg:order-1">{list}</div>
      <div
        ref={detailRef}
        className="order-1 min-w-0 scroll-mt-4 rounded-xl border lg:sticky lg:top-4 lg:order-2 lg:max-h-[calc(100svh-2rem)] lg:overflow-y-auto"
      >
        {detail}
      </div>
    </div>
  );
}

/** One row of the left list; keeps the list's filters and only swaps the selection. */
export function MasterDetailItem({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "true" : undefined}
        className={cn(
          "block space-y-1 px-3 py-2.5 transition-colors hover:bg-muted/50",
          active && "bg-muted hover:bg-muted",
        )}
      >
        {children}
      </Link>
    </li>
  );
}
