"use client";

import { PackageCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";

import { ProductImage } from "@/components/shared/product-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { dismissReviewPrompt } from "../actions";
import { type ReviewableOrder, ReviewFormDialog } from "./review-form-dialog";

/** Closed via X: hide for this tab session ("Nanti" is permanent per order). */
const SESSION_KEY = "kenbike:review-prompt-closed";

const noopSubscribe = () => () => {};

function closedThisSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberClosed() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Storage blocked: just close it for this page.
  }
}

/**
 * "Order delivered" modal for buyers with unreviewed delivered orders: "Beri ulasan"
 * opens the form, "Nanti" stops offering that order.
 */
export function ReviewPrompt({ orders, userId }: { orders: ReviewableOrder[]; userId: string }) {
  const t = useTranslations("ReviewForm");
  // Server: treated as closed (not rendered), so hydration matches.
  const closedBefore = useSyncExternalStore(noopSubscribe, closedThisSession, () => true);
  const [queue, setQueue] = useState(orders);
  const [closed, setClosed] = useState(false);
  const [reviewing, setReviewing] = useState<ReviewableOrder | null>(null);
  const current = queue[0];
  const open = Boolean(current) && !closedBefore && !closed && reviewing === null;

  return (
    <>
      {current && (
        <Dialog
          open={open}
          onOpenChange={(value) => {
            if (value) return;
            setClosed(true);
            rememberClosed();
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader className="items-center text-center">
              <PackageCheckIcon className="size-10 text-primary" aria-hidden="true" />
              <DialogTitle>{t("promptTitle")}</DialogTitle>
              <DialogDescription>
                {t.rich("promptDescription", {
                  orderNumber: current.orderNumber,
                  mono: (chunks) => <span className="font-mono">{chunks}</span>,
                })}
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-2">
              {current.items.slice(0, 3).map((item, i) => (
                <li key={`${item.name}-${i}`} className="flex items-center gap-3 text-sm">
                  <ProductImage
                    path={item.image}
                    alt={item.name}
                    sizes="40px"
                    className="size-10 shrink-0"
                  />
                  <span className="min-w-0 truncate">{item.name}</span>
                </li>
              ))}
              {current.items.length > 3 && (
                <li className="text-xs text-muted-foreground">
                  {t("moreItems", { count: current.items.length - 3 })}
                </li>
              )}
            </ul>
            <DialogFooter className="gap-2 sm:justify-center">
              <Button
                variant="outline"
                onClick={() => {
                  void dismissReviewPrompt(current.orderId);
                  setQueue((q) => q.slice(1));
                }}
              >
                {t("later")}
              </Button>
              <Button onClick={() => setReviewing(current)}>{t("review")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {reviewing && (
        <ReviewFormDialog
          order={reviewing}
          userId={userId}
          open
          onOpenChange={(value) => {
            if (value) return;
            setReviewing(null);
            // This order is handled; offer the next one, if any.
            setQueue((q) => q.slice(1));
          }}
        />
      )}
    </>
  );
}
