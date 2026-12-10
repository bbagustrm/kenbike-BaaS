import { useTranslations } from "next-intl";

import { Price } from "@/components/shared/price";

/** Subtotal, shipping, and total rows, shared by the buyer and admin order pages. */
export function OrderTotals({
  order,
}: {
  order: {
    subtotal: number;
    shippingCost: number;
    total: number;
    courier: { code: string; service: string };
  };
}) {
  const t = useTranslations("Orders");
  const courier = `${order.courier.code.toUpperCase()} ${order.courier.service.toUpperCase()}`;
  return (
    <dl className="space-y-2 border-t pt-4 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">{t("subtotal")}</dt>
        <dd>
          <Price min={order.subtotal} className="font-normal" />
        </dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">{t("shippingWith", { courier })}</dt>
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
  );
}
