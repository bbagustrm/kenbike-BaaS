import "server-only";

import { getTranslations } from "next-intl/server";

import type { ActionState } from "@/lib/action-state";
import { BiteshipError, cancelOrder as cancelBiteshipOrder } from "@/lib/biteship/client";
import { dbErrorMessage } from "@/lib/db-errors";
import { errorMessage, log } from "@/lib/log";
import { serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";

import { isCancellable } from "./schemas";

/**
 * Cancels a paid order as the signed-in user (owning buyer or admin): the Biteship
 * order is cancelled first, then the cancel_paid_order RPC restocks and creates the
 * refund. The order is read with the session, so RLS stops buyers from cancelling
 * someone else's shipment.
 */
export async function cancelPaidOrder(params: {
  orderId: string;
  reason: string;
  restock: boolean;
  actor: "customer" | "admin";
}): Promise<ActionState & { amount?: number }> {
  const supabase = await createClient();
  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, payment_status, shipping_status, shipment:shipments (biteship_order_id)",
    )
    .eq("id", params.orderId)
    .maybeSingle();
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (!order) return { status: "error", message: await serverError("db.order_not_found") };
  const t = await getTranslations("Refunds.notices");
  if (!isCancellable(order.payment_status, order.shipping_status)) {
    return { status: "error", message: t("notCancellable") };
  }

  const biteshipOrderId = order.shipment?.biteship_order_id;
  if (biteshipOrderId) {
    try {
      await cancelBiteshipOrder(
        biteshipOrderId,
        params.actor === "admin" ? "Dibatalkan admin KenBike" : "Dibatalkan pembeli",
      );
    } catch (cause) {
      log("warn", "refund.biteship_cancel_failed", {
        orderNumber: order.order_number,
        message: errorMessage(cause),
      });
      return {
        status: "error",
        message:
          cause instanceof BiteshipError
            ? t("shipmentNotCancellable", {
                reason: await serverError(`shipping.${cause.reason}`),
              })
            : t("shipmentCancelFailed"),
      };
    }
  }

  const { data: cancelled, error: rpcError } = await supabase.rpc("cancel_paid_order", {
    p_order_id: order.id,
    p_reason: params.reason,
    p_restock: params.restock,
  });
  if (rpcError) {
    log("error", "refund.cancel_failed", {
      orderNumber: order.order_number,
      biteshipCancelled: Boolean(biteshipOrderId),
      message: rpcError.message,
    });
    return { status: "error", message: await dbErrorMessage(rpcError) };
  }

  log("info", "refund.order_cancelled", { orderNumber: order.order_number, actor: params.actor });
  return {
    status: "success",
    message: t("cancelled"),
    amount: cancelled.total_amount,
  };
}
