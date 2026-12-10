"use client";

import { RefreshCwIcon, TruckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ActionState } from "@/lib/action-state";

import { resolveAttention, retryShipment, syncOrderPayment } from "../actions";

type OrderActionsProps = {
  orderId: string;
  canCreateShipment: boolean;
  hasAttention: boolean;
  /** Extra actions (e.g. "Cancel & refund") rendered on the same row. */
  children?: React.ReactNode;
};

/** Admin actions for one order; each is logged on the timeline. */
export function OrderActions(props: OrderActionsProps) {
  const t = useTranslations("Admin.orders.actions");
  const [pending, startTransition] = useTransition();
  const run = (action: (id: string) => Promise<ActionState>) =>
    startTransition(async () => {
      const result = await action(props.orderId);
      if (result.status === "error") toast.error(result.message);
      else toast.success(result.message);
    });

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" disabled={pending} onClick={() => run(syncOrderPayment)}>
        {pending ? <Spinner /> : <RefreshCwIcon />}
        {t("syncPayment")}
      </Button>
      {props.canCreateShipment && (
        <Button size="sm" disabled={pending} onClick={() => run(retryShipment)}>
          <TruckIcon />
          {t("createShipment")}
        </Button>
      )}
      {props.hasAttention && (
        <ConfirmDialog
          trigger={<Button variant="outline" size="sm" disabled={pending} />}
          triggerLabel={t("resolve")}
          title={t("resolveTitle")}
          description={t("resolveDescription")}
          confirmLabel={t("resolve")}
          onConfirm={() => resolveAttention(props.orderId)}
        />
      )}
      {props.children}
    </div>
  );
}
