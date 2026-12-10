import { PackageIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { MyConversation } from "../queries";

/** Buyer conversation list (server component). */
export function MyConversationList({ conversations }: { conversations: MyConversation[] }) {
  const t = useTranslations("Chat");
  const locale = useLocale();
  return (
    <ul className="divide-y overflow-hidden rounded-xl border">
      {conversations.map((c) => (
        <li key={c.id}>
          <Link
            href={`/account/messages/${c.id}`}
            className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
          >
            <span
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                c.unread ? "bg-primary" : "bg-transparent",
              )}
              aria-label={c.unread ? t("newReply") : undefined}
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2">
                {c.orderNumber && (
                  <PackageIcon
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-label={t("order")}
                  />
                )}
                <span
                  className={cn("min-w-0 flex-1 truncate text-sm", c.unread && "font-semibold")}
                >
                  {/* Order chats store an Indonesian subject; reword it from the number. */}
                  {c.orderNumber ? t("orderSubject", { number: c.orderNumber }) : c.subject}
                </span>
                <time dateTime={c.lastMessageAt} className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(c.lastMessageAt, locale)}
                </time>
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {c.lastSender === "customer"
                  ? t("fromYou", { text: c.preview })
                  : c.lastSender === "admin"
                    ? `KenBike: ${c.preview}`
                    : c.preview}
              </p>
              {c.status === "closed" && (
                <span className="text-xs text-muted-foreground">{t("closedHint")}</span>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
