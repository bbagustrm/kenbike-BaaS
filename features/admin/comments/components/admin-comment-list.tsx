import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { MasterDetailItem } from "@/features/admin/components/master-detail";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { AdminComment } from "../queries";
import { AdminReplyForm, CommentModeration } from "./comment-actions";

/** Left pane: one compact row per question. */
export function AdminCommentSummaries({
  comments,
  selectedId,
  hrefFor,
}: {
  comments: AdminComment[];
  selectedId: string | null;
  hrefFor: (id: string) => string;
}) {
  const t = useTranslations("Admin.comments");
  const locale = useLocale();
  return (
    <ul className="divide-y overflow-hidden rounded-xl border">
      {comments.map((c) => (
        <MasterDetailItem key={c.id} href={hrefFor(c.id)} active={c.id === selectedId}>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium">{c.authorName}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatDateTime(c.createdAt, locale)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {!c.answered && !c.isHidden && (
              <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                {t("filters.unanswered")}
              </Badge>
            )}
            {c.isHidden && (
              <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                {t("filters.hidden")}
              </Badge>
            )}
            {c.replies.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {t("replyCount", { count: c.replies.length })}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">{c.productName}</p>
          <p className="line-clamp-2 text-sm break-words">{c.body}</p>
        </MasterDetailItem>
      ))}
    </ul>
  );
}

/** Right pane: the question with its reply thread, moderation, and reply form. */
export function AdminCommentDetail({ comment: c }: { comment: AdminComment }) {
  const t = useTranslations("Admin.comments");
  const locale = useLocale();
  return (
    <div className={cn("space-y-3 p-4", c.isHidden && "bg-muted/40")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{c.authorName}</span>
            {c.authorEmail && <span className="text-muted-foreground">{c.authorEmail}</span>}
            {!c.answered && !c.isHidden && (
              <Badge variant="destructive">{t("filters.unanswered")}</Badge>
            )}
            {c.isHidden && <Badge variant="outline">{t("filters.hidden")}</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(c.createdAt, locale)} ·{" "}
            <Link
              href={`/products/${c.productSlug}#komentar`}
              target="_blank"
              className="underline-offset-4 hover:underline"
            >
              {c.productName}
            </Link>
          </p>
        </div>
        <CommentModeration commentId={c.id} hidden={c.isHidden} />
      </div>

      <p className="text-sm break-words whitespace-pre-line">{c.body}</p>

      {c.replies.length > 0 && (
        <ul className="ml-4 space-y-3 border-l-2 pl-3 sm:ml-6">
          {c.replies.map((r) => (
            <li key={r.id} className={cn("space-y-1", r.isHidden && "opacity-60")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{r.authorName}</span>
                  {r.authorIsAdmin && (
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      Admin
                    </Badge>
                  )}
                  {r.isHidden && <Badge variant="outline">{t("filters.hidden")}</Badge>}
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(r.createdAt, locale)}
                  </span>
                </div>
                <CommentModeration commentId={r.id} hidden={r.isHidden} isReply />
              </div>
              <p className="text-sm break-words whitespace-pre-line">{r.body}</p>
            </li>
          ))}
        </ul>
      )}

      {!c.isHidden && <AdminReplyForm productId={c.productId} commentId={c.id} />}
    </div>
  );
}
