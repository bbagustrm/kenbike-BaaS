import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RatingStars } from "@/components/shared/rating-stars";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reviewPhotoUrl } from "@/features/reviews/types";
import { MasterDetailItem } from "@/features/admin/components/master-detail";
import { Link } from "@/i18n/navigation";
import { formatDate, formatDateTime } from "@/lib/format";

import { deleteReview } from "../actions";
import type { AdminReview } from "../queries";
import { ReviewReplyDialog } from "./review-reply-dialog";

/** Left pane: one compact row per review. */
export function AdminReviewSummaries({
  reviews,
  selectedId,
  hrefFor,
}: {
  reviews: AdminReview[];
  selectedId: string | null;
  hrefFor: (id: string) => string;
}) {
  const t = useTranslations("Admin.reviews");
  const locale = useLocale();
  return (
    <ul className="divide-y overflow-hidden rounded-xl border">
      {reviews.map((review) => (
        <MasterDetailItem
          key={review.id}
          href={hrefFor(review.id)}
          active={review.id === selectedId}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium">{review.reviewerName}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatDate(review.createdAt, locale)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <RatingStars value={review.rating} size="xs" />
            {!review.adminReply && (
              <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                {t("statusFilters.unreplied")}
              </Badge>
            )}
            {review.source === "imported" && (
              <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                {t("sourceFilters.imported")}
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {review.products.map((p) => p.name).join(", ")}
          </p>
          {review.body && <p className="line-clamp-2 text-sm">{review.body}</p>}
        </MasterDetailItem>
      ))}
    </ul>
  );
}

/** Right pane: the full review with its reply thread and actions. */
export function AdminReviewDetail({ review }: { review: AdminReview }) {
  const t = useTranslations("Admin.reviews");
  const tAdmin = useTranslations("Admin");
  const locale = useLocale();
  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{review.reviewerName}</span>
            <RatingStars value={review.rating} size="xs" />
            {review.source === "imported" && (
              <Badge variant="outline">{t("sourceFilters.imported")}</Badge>
            )}
            {!review.adminReply && (
              <Badge variant="destructive">{t("statusFilters.unreplied")}</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatDate(review.createdAt, locale)}
            {review.orderNumber && (
              <>
                {" · "}
                <Link
                  href={`/admin/orders/${encodeURIComponent(review.orderNumber)}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {review.orderNumber}
                </Link>
              </>
            )}
          </p>
          <p className="text-xs">
            {review.products.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ", "}
                <Link
                  href={`/products/${p.slug}`}
                  target="_blank"
                  className="underline-offset-4 hover:underline"
                >
                  {p.name}
                </Link>
                {p.variantLabel && (
                  <span className="text-muted-foreground"> ({p.variantLabel})</span>
                )}
              </span>
            ))}
          </p>
        </div>
        <div className="flex gap-2">
          <ReviewReplyDialog
            reviewId={review.id}
            reviewerName={review.reviewerName}
            initial={review.adminReply}
          />
          <ConfirmDialog
            trigger={<Button variant="ghost" size="sm" className="text-destructive" />}
            triggerLabel={tAdmin("delete")}
            title={t("delete.title")}
            description={t("delete.description")}
            confirmLabel={t("delete.confirm")}
            destructive
            onConfirm={deleteReview.bind(null, review.id)}
          />
        </div>
      </div>

      {review.body && <p className="text-sm whitespace-pre-line">{review.body}</p>}
      {review.photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.photos.map((path) => (
            <a key={path} href={reviewPhotoUrl(path)} target="_blank" rel="noopener noreferrer">
              <Image
                src={reviewPhotoUrl(path)}
                alt=""
                width={64}
                height={64}
                className="size-14 rounded-lg border object-cover"
              />
            </a>
          ))}
        </div>
      )}
      {review.adminReply && (
        <div className="ml-4 space-y-1 border-l-2 pl-3 text-sm">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium">KenBike</span>
            <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
              Admin
            </Badge>
            {review.adminReplyAt && (
              <span className="text-muted-foreground">
                {formatDateTime(review.adminReplyAt, locale)}
              </span>
            )}
          </div>
          <p className="whitespace-pre-line text-muted-foreground">{review.adminReply}</p>
        </div>
      )}
    </div>
  );
}
