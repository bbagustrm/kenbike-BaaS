"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";

import { cancelMyOrder, payOrder, syncPaymentStatus } from "../actions";
import { openSnap } from "./snap";

const POLL_MS = 5_000;
const POLL_LIMIT_MS = 10 * 60_000;

/**
 * Actions for a `pending_payment` order: pay (reopen Snap), change method (new
 * attempt), cancel. Polls the server because the Midtrans webhook is the source of truth.
 */
export function PaymentPanel({
  orderNumber,
  expiresAt,
}: {
  orderNumber: string;
  expiresAt: string;
}) {
  const router = useRouter();
  const t = useTranslations("Checkout.payment");
  const [pending, startTransition] = useTransition();
  // DB status every 5 s; every 15 s also ask Midtrans (webhook fallback).
  usePolling((tick) => {
    if (tick % 3 === 0) void syncPaymentStatus(orderNumber).then(() => router.refresh());
    else router.refresh();
  });

  const pay = (changeMethod: boolean) =>
    startTransition(async () => {
      const result = await payOrder(orderNumber, changeMethod);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      try {
        await openSnap(result.token);
      } catch {
        toast.error(t("snapFailed"));
      }
      await syncPaymentStatus(orderNumber);
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <Countdown expiresAt={expiresAt} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" className="sm:flex-1" disabled={pending} onClick={() => pay(false)}>
          {pending && <Spinner />}
          {t("payNow")}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="sm:flex-1"
          disabled={pending}
          onClick={() => pay(true)}
        >
          {t("changeMethod")}
        </Button>
      </div>
      <ConfirmDialog
        trigger={<Button variant="ghost" className="w-full text-destructive" disabled={pending} />}
        triggerLabel={t("cancel")}
        title={t("cancelTitle")}
        description={t("cancelDescription")}
        confirmLabel={t("cancel")}
        destructive
        onConfirm={() => cancelMyOrder(orderNumber)}
      />
    </div>
  );
}

/** Refreshes status while the tab is visible, for up to 10 minutes. */
function usePolling(callback: (tick: number) => void) {
  const onTick = useEffectEvent(callback);
  useEffect(() => {
    const started = Date.now();
    let tick = 0;
    const timer = setInterval(() => {
      if (Date.now() - started > POLL_LIMIT_MS) clearInterval(timer);
      else if (document.visibilityState === "visible") onTick(++tick);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);
}

function Countdown({ expiresAt }: { expiresAt: string }) {
  const t = useTranslations("Checkout.payment");
  const end = new Date(expiresAt).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  // First render (server/hydration) has no clock, to avoid a mismatch.
  if (now === null) return <p className="h-5" />;
  const left = Math.max(0, end - now);
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <p className="text-sm" aria-live="polite">
      {t.rich("countdown", {
        remaining: `${pad(h)}:${pad(m)}:${pad(s)}`,
        clock: (chunks) => <span className="font-semibold tabular-nums">{chunks}</span>,
      })}
    </p>
  );
}
