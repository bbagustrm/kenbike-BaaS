"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Unread conversation count (admin: awaiting reply; buyer: new replies). `live`
 * subscribes to Realtime (account/admin areas); without it (e.g. the site header) it
 * loads on mount and tab focus, so not every visitor opens a websocket. Hidden when 0.
 */
export function UnreadBadge({ className, live = false }: { className?: string; live?: boolean }) {
  const t = useTranslations("Common");
  const [count, setCount] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const { data } = await supabase.rpc("unread_conversation_count");
        setCount(data ?? 0);
      }, 300);
    };
    load();

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);

    const channel = live
      ? supabase
          .channel(`chat:unread:${crypto.randomUUID()}`)
          .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, load)
          .subscribe()
      : null;

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [live]);

  if (count === 0) return null;
  return (
    <span
      className={cn(
        "flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-medium text-white tabular-nums",
        className,
      )}
      aria-label={t("unreadConversations", { count })}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
