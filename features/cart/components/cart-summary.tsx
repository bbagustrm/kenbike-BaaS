"use client";

import { useTranslations } from "next-intl";

import { Price } from "@/components/shared/price";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

import { isPurchasable, subtotal } from "../items";
import { useCartStore } from "../store";
import type { CartLine } from "../types";

/**
 * Drawer subtotal with one button: guests are sent to sign in first, signed-in users
 * to /checkout (which checks the address).
 */
export function CartSummary({ lines, onNavigate }: { lines: CartLine[]; onNavigate?: () => void }) {
  const t = useTranslations("Cart");
  const userId = useCartStore((s) => s.userId);
  const blocked = lines.some((l) => !isPurchasable(l));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{t("subtotal")}</span>
        <Price min={subtotal(lines)} className="text-lg" />
      </div>
      <p className="text-xs text-muted-foreground">{t("shippingAtCheckout")}</p>
      {blocked && <p className="text-xs text-destructive">{t("blocked")}</p>}
      <Link
        href={userId ? "/checkout" : "/login?next=/checkout"}
        onClick={onNavigate}
        aria-disabled={blocked || undefined}
        className={buttonVariants({
          size: "lg",
          className: blocked ? "pointer-events-none w-full opacity-50" : "w-full",
        })}
      >
        {userId ? t("checkout") : t("signInToCheckout")}
      </Link>
    </div>
  );
}
