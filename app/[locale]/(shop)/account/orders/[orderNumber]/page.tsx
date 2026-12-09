import { ChevronLeftIcon, ClockIcon, ExternalLinkIcon, MapPinIcon, TruckIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Price } from "@/components/shared/price";
import { ProductImage } from "@/components/shared/product-image";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentPanel, SnapScript } from "@/features/checkout";
import { OrderChatButton } from "@/features/chat";
import { canDownloadInvoice, InvoiceButton } from "@/features/documents";
import { CancelOrderDialog, isCancellable, RefundPanel } from "@/features/refunds";
import { customerCancelOrder } from "@/features/refunds/actions";
import { getRefund } from "@/features/refunds/queries";
import { MyReviewCard, ReviewOrderButton } from "@/features/reviews";
import { getMyOrderReview } from "@/features/reviews/queries";
import {
  BuyAgainButton,
  OrderTimeline,
  OrderTotals,
  orderDisplayStatus,
  StatusBadge,
} from "@/features/orders";
import { getMyOrder } from "@/features/orders/queries";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatRupiah } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Orders");
  return { title: t("detailMetaTitle"), robots: { index: false } };
}

const PAYMENT_BUFFER_MS = 15 * 60_000;

export default function OrderDetailPage({
  params,
}: PageProps<"/[locale]/account/orders/[orderNumber]">) {
  const t = useTranslations("Orders");
  return (
    <div className="space-y-6">
      <Link
        href="/account/orders"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ChevronLeftIcon />
        {t("allOrders")}
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        {params.then(({ orderNumber }) => (
          <OrderDetail orderNumber={decodeURIComponent(orderNumber)} />
        ))}
      </Suspense>
      <SnapScript />
    </div>
  );
}

async function OrderDetail({ orderNumber }: { orderNumber: string }) {
  const user = await requireUser(`/account/orders/${encodeURIComponent(orderNumber)}`);
  const order = await getMyOrder(orderNumber);
  if (!order) notFound();
  const delivered = order.shippingStatus === "delivered";
  const [refund, review, t, locale] = await Promise.all([
    order.paymentStatus === "paid" ? null : getRefund(order.id),
    delivered ? getMyOrderReview(order.id) : null,
    getTranslations("Orders"),
    getLocale(),
  ]);

  const status = orderDisplayStatus(order.paymentStatus, order.shippingStatus);
  const pending = order.paymentStatus === "pending_payment";
  const deadline =
    order.payment?.status === "pending"
      ? order.payment.expiresAt
      : new Date(new Date(order.expiresAt).getTime() - PAYMENT_BUFFER_MS).toISOString();
  const a = order.address;
  const finished = !pending;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-xl font-semibold">{order.orderNumber}</h2>
            <StatusBadge {...status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {t("createdAt", { date: formatDateTime(order.createdAt, locale) })}
            {order.paidAt && ` · ${t("paidAt", { date: formatDateTime(order.paidAt, locale) })}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canDownloadInvoice(order.paymentStatus) && (
            <InvoiceButton orderNumber={order.orderNumber} />
          )}
          {delivered && !review && (
            <ReviewOrderButton
              userId={user.id}
              order={{
                orderId: order.id,
                orderNumber: order.orderNumber,
                items: order.items.map((i) => ({
                  name: i.name,
                  variant: i.variantLabel,
                  image: i.imagePath,
                  quantity: i.quantity,
                })),
              }}
            />
          )}
          <OrderChatButton orderId={order.id} />
          {finished && <BuyAgainButton orderNumber={order.orderNumber} />}
          {isCancellable(order.paymentStatus, order.shippingStatus) && (
            <CancelOrderDialog
              orderId={order.id}
              total={formatRupiah(order.total)}
              action={customerCancelOrder}
            />
          )}
        </div>
      </div>

      {pending && (
        <Card>
          <CardHeader>
            <CardTitle>{t("awaitingPayment")}</CardTitle>
          </CardHeader>
          <CardContent>
            <PaymentPanel orderNumber={order.orderNumber} expiresAt={deadline} />
          </CardContent>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("items")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <ProductImage
                      path={item.imagePath}
                      alt={item.name}
                      sizes="64px"
                      className="size-16 shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">{item.name}</p>
                      {item.variantLabel && (
                        <p className="text-muted-foreground">{item.variantLabel}</p>
                      )}
                      {item.preorderDays !== null && (
                        <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                          <ClockIcon className="size-3" aria-hidden="true" />
                          {t("preorder", { days: item.preorderDays })}
                        </p>
                      )}
                      <p className="text-muted-foreground">
                        {item.quantity} × <Price min={item.price} className="font-normal" />
                      </p>
                    </div>
                    <Price min={item.price * item.quantity} className="text-sm" />
                  </li>
                ))}
              </ul>
              <OrderTotals order={order} />
              {order.payment?.channel && order.paymentStatus === "paid" && (
                <p className="text-xs text-muted-foreground">
                  {t("paidVia", { channel: order.payment.channel.toUpperCase() })}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("history")}</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderTimeline entries={order.timeline} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {review && <MyReviewCard review={review} />}
          {refund && <RefundPanel orderId={order.id} refund={refund} />}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TruckIcon className="size-4" aria-hidden="true" />
                {t("shipping")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                {order.courier.code.toUpperCase()} · {order.courier.service.toUpperCase()}
              </p>
              {order.shipment?.waybillId ? (
                <p>
                  {t.rich("waybill", {
                    waybill: order.shipment.waybillId,
                    mono: (chunks) => <span className="font-mono font-medium">{chunks}</span>,
                  })}
                </p>
              ) : (
                <p className="text-muted-foreground">
                  {order.paymentStatus === "paid" ? t("waybillPending") : t("shippingAfterPayment")}
                </p>
              )}
              {order.shipment?.trackingUrl && (
                <a
                  href={order.shipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  {t("track")}
                  <ExternalLinkIcon />
                </a>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPinIcon className="size-4" aria-hidden="true" />
                {t("destination")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">{a.recipient_name}</p>
              <p className="text-muted-foreground">{a.phone}</p>
              <p className="text-muted-foreground">
                {a.address_line}, {[a.district, a.city, a.province].filter(Boolean).join(", ")}{" "}
                {a.postal_code}
              </p>
              {a.note && (
                <p className="text-xs text-muted-foreground">
                  {t("addressNote", { note: a.note })}
                </p>
              )}
            </CardContent>
          </Card>

          {order.note && (
            <Card>
              <CardHeader>
                <CardTitle>{t("sellerNote")}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{order.note}</CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
