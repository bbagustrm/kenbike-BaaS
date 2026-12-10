import { CheckCircle2Icon, ClockIcon, XCircleIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { Price } from "@/components/shared/price";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentPanel, SnapScript } from "@/features/checkout";
import { getMyOrderPayment, type PaymentStatus } from "@/features/checkout/queries";
import { ClientMessages } from "@/i18n/client-messages";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { firstParam } from "@/lib/search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Checkout.finish");
  return { title: t("metaTitle"), robots: { index: false } };
}

/**
 * Landing page after Snap (also Midtrans' Finish/Unfinish/Error URL). Status
 * comes from the DB: client callbacks are untrusted, only the webhook updates it.
 */
export default function FinishPage({ searchParams }: PageProps<"/[locale]/checkout/finish">) {
  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <ClientMessages namespaces={["Checkout"]}>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          {searchParams.then((sp) => (
            <Finish orderNumber={firstParam(sp.order) ?? ""} />
          ))}
        </Suspense>
      </ClientMessages>
      <SnapScript />
    </Container>
  );
}

const TONE: Record<PaymentStatus, "ok" | "wait" | "bad"> = {
  pending_payment: "wait",
  paid: "ok",
  refund_pending: "bad",
  expired: "bad",
  cancelled: "bad",
  failed: "bad",
  refunded: "bad",
};

const PAYMENT_BUFFER_MS = 15 * 60_000;

async function Finish({ orderNumber }: { orderNumber: string }) {
  await requireUser(`/checkout/finish?order=${encodeURIComponent(orderNumber)}`);
  const order = await getMyOrderPayment(orderNumber);
  if (!order) notFound();

  const [t, locale] = await Promise.all([getTranslations("Checkout"), getLocale()]);
  const tone = TONE[order.paymentStatus];
  const Icon = tone === "ok" ? CheckCircle2Icon : tone === "wait" ? ClockIcon : XCircleIcon;
  // Payment deadline: the pending attempt's, else the order's minus 15 minutes.
  const deadline =
    order.attempt?.status === "pending"
      ? order.attempt.expiresAt
      : new Date(new Date(order.expiresAt).getTime() - PAYMENT_BUFFER_MS).toISOString();

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Icon
          className={
            tone === "ok"
              ? "size-8 shrink-0 text-emerald-600"
              : tone === "wait"
                ? "size-8 shrink-0 text-amber-600"
                : "size-8 shrink-0 text-destructive"
          }
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {t(`finish.status.${order.paymentStatus}.title`)}
          </h1>
          <p className="text-muted-foreground">
            {t(`finish.status.${order.paymentStatus}.description`)}
          </p>
          <p className="text-sm text-muted-foreground">
            {t.rich("finish.orderNumber", {
              number: order.orderNumber,
              date: formatDateTime(order.createdAt, locale),
              mono: (chunks) => (
                <span className="font-mono font-medium text-foreground">{chunks}</span>
              ),
            })}
          </p>
        </div>
      </div>

      {order.paymentStatus === "pending_payment" && (
        <Card>
          <CardContent>
            <PaymentPanel orderNumber={order.orderNumber} expiresAt={deadline} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("finish.summary")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y text-sm">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-4 py-2 first:pt-0">
                <span>
                  {item.name}
                  {item.variantLabel && (
                    <span className="text-muted-foreground"> · {item.variantLabel}</span>
                  )}
                  <span className="text-muted-foreground"> × {item.quantity}</span>
                </span>
                <Price min={item.price * item.quantity} className="font-normal" />
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("subtotal")}</dt>
              <dd>
                <Price min={order.subtotal} className="font-normal" />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                {t("finish.shippingWith", { courier: order.courier })}
              </dt>
              <dd>
                <Price min={order.shippingCost} className="font-normal" />
              </dd>
            </div>
            <div className="flex justify-between text-base">
              <dt className="font-medium">{t("total")}</dt>
              <dd>
                <Price min={order.total} />
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link href={`/account/orders/${order.orderNumber}`} className={buttonVariants()}>
          {t("finish.viewOrder")}
        </Link>
        <Link href="/products" className={buttonVariants({ variant: "outline" })}>
          {t("finish.continueShopping")}
        </Link>
      </div>
    </div>
  );
}
