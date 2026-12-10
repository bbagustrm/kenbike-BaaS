import { AlertTriangleIcon, ExternalLinkIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime, formatRupiah } from "@/lib/format";

import type { Refund } from "../queries";
import { cancelReasonKey } from "../schemas";
import { CompleteRefundDialog } from "./complete-refund-dialog";
import { RefundAccountDialog } from "./refund-account-dialog";

/** An order's refund status; `admin` shows the completion actions. */
export function RefundPanel({
  orderId,
  refund,
  admin = false,
}: {
  orderId: string;
  refund: Refund;
  admin?: boolean;
}) {
  const t = useTranslations("Refunds");
  const locale = useLocale();
  const done = refund.status === "completed";
  const overdue = admin && refund.accountOverdue;
  const reasonKey = cancelReasonKey(refund.reason);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardAction>
          <Badge variant={done ? "secondary" : "outline"}>{t(`status.${refund.status}`)}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {overdue && (
          <p className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-2 text-amber-700 dark:text-amber-400">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {t("overdue")}
          </p>
        )}
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">{t("amount")}</dt>
          <dd className="font-medium">{formatRupiah(refund.amount)}</dd>
          <dt className="text-muted-foreground">{t("reason")}</dt>
          <dd>{reasonKey ? t(`reasons.${reasonKey}`) : refund.reason}</dd>
          <dt className="text-muted-foreground">{t("cancelledLabel")}</dt>
          <dd>
            {t("cancelledBy", {
              date: formatDateTime(refund.createdAt, locale),
              actor: refund.requestedBy,
            })}
          </dd>
        </dl>

        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">{t("destination")}</p>
          {refund.account ? (
            <p>
              <span className="font-medium">{refund.account.bankName}</span>{" "}
              <span className="font-mono">{refund.account.accountNumber}</span>
              <br />
              {t("holder", { name: refund.account.accountHolder })}
            </p>
          ) : (
            <p className="text-muted-foreground">
              {t("notFilled")} {admin ? t("notFilledAdmin") : t("notFilledBuyer")}
            </p>
          )}
        </div>

        {done ? (
          <div className="space-y-1">
            {refund.processedAt && (
              <p>{t("completedAt", { date: formatDateTime(refund.processedAt, locale) })}</p>
            )}
            {refund.note && <p className="text-muted-foreground">{refund.note}</p>}
            {refund.proofUrl && (
              <a
                href={refund.proofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4"
              >
                {t("viewProof")}
                <ExternalLinkIcon className="size-3.5" />
              </a>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <RefundAccountDialog orderId={orderId} initial={refund.account} />
            {admin && (
              <CompleteRefundDialog orderId={orderId} hasAccount={Boolean(refund.account)} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
