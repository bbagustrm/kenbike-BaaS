"use client";

import { ShoppingCartIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";

import { countItems } from "../items";
import { setCartDrawerOpen, useCartStore } from "../store";
import { CartLines } from "./cart-lines";
import { CartSummary } from "./cart-summary";

/** Navbar cart icon with a count badge; opens the cart drawer. */
export function CartButton() {
  const t = useTranslations("Cart");
  const open = useCartStore((s) => s.drawerOpen);
  const lines = useCartStore((s) => s.lines);
  const count = useCartStore((s) =>
    s.userId === undefined || !s.hydrated
      ? 0
      : s.userId
        ? countItems(s.lines ?? [])
        : countItems(s.guestItems),
  );
  const close = () => setCartDrawerOpen(false);

  return (
    <Sheet open={open} onOpenChange={setCartDrawerOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={t("button", { count })}
          />
        }
      >
        <ShoppingCartIcon />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{count > 0 ? t("titleWithCount", { count }) : t("title")}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4">
          {lines === null ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : lines.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
                <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
              </EmptyHeader>
              <Link href="/products" onClick={close} className={buttonVariants()}>
                {t("startShopping")}
              </Link>
            </Empty>
          ) : (
            <CartLines lines={lines} onNavigate={close} />
          )}
        </div>

        {lines && lines.length > 0 && (
          <SheetFooter className="border-t">
            <CartSummary lines={lines} onNavigate={close} />
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
