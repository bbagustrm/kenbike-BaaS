import "server-only";

import { getTranslations } from "next-intl/server";

import { publicEnv } from "@/lib/env/public";
import { errorMessage, log } from "@/lib/log";
import {
  cancelTransaction,
  createSnapTransaction,
  getTransactionStatus,
  MidtransError,
} from "@/lib/midtrans/client";
import { buildSnapItems, paymentAttemptExpiry } from "@/lib/midtrans/mapping";
import { serverError } from "@/lib/server-error";
import { createAdminClient } from "@/lib/supabase/admin";

export type PaymentResult =
  | { ok: true; orderNumber: string; token: string }
  | { ok: false; orderNumber?: string; message: string };

type PaymentCustomer = { name: string; email?: string };

/** Don't reuse a Snap token with less time left than this. */
const REUSE_MIN_MS = 2 * 60_000;

/** Midtrans statuses meaning money arrived (or is arriving); don't create a new attempt. */
const SETTLED = new Set(["settlement", "capture"]);

/**
 * Cancels the old pending Midtrans attempt before a new one (prevents double payment).
 * `false` = it turned out to be paid already.
 */
async function cancelPendingAttempt(gatewayOrderId: string): Promise<boolean> {
  const result = await cancelTransaction(gatewayOrderId);
  if (result !== "not_cancellable") return true;
  const status = await getTransactionStatus(gatewayOrderId);
  return !status || !SETTLED.has(status.transaction_status);
}

/**
 * Prepares Snap payment for a `pending_payment` order (docs/PRD.md §3.4, §3.6):
 * - `reuse`: reopen the still-valid pending attempt's token;
 * - otherwise cancel the old pending attempt, then create one expiring at
 *   MIN(now + 23h45m, order.expires_at − 15m).
 * All `payments` writes use the service role (customers only read).
 * Callers MUST have verified the order belongs to the signed-in user.
 */
export async function preparePayment(
  orderId: string,
  customer: PaymentCustomer,
  { reuse }: { reuse: boolean },
): Promise<PaymentResult> {
  const admin = createAdminClient();
  const t = await getTranslations("Checkout.errors");
  const { data: order, error } = await admin
    .from("orders")
    .select(
      `id, order_number, total_amount, shipping_cost, courier_code, courier_service, expires_at,
       payment_status, shipping_address_snapshot,
       items:order_items (variant_id, product_name_snapshot, variant_label_snapshot, price_at_purchase, quantity),
       payments (id, gateway_order_id, snap_token, status, expires_at)`,
    )
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error(`preparePayment(order): ${error.message}`);
  if (!order) return { ok: false, message: await serverError("db.order_not_found") };

  const orderNumber = order.order_number;
  if (order.payment_status !== "pending_payment") {
    return { ok: false, orderNumber, message: t("notAwaitingPayment") };
  }

  const now = new Date();
  const pending = order.payments.find((p) => p.status === "pending");
  if (pending) {
    const stillValid = new Date(pending.expires_at).getTime() - now.getTime() > REUSE_MIN_MS;
    if (reuse && pending.snap_token && stillValid) {
      return { ok: true, orderNumber, token: pending.snap_token };
    }
    if (!(await cancelPendingAttempt(pending.gateway_order_id))) {
      return { ok: false, orderNumber, message: t("previousPaid") };
    }
    const { error: cancelError } = await admin
      .from("payments")
      .update({ status: "cancel" })
      .eq("id", pending.id)
      .eq("status", "pending");
    if (cancelError) throw new Error(`preparePayment(cancel): ${cancelError.message}`);
  }

  const expiry = paymentAttemptExpiry(now, new Date(order.expires_at));
  if (!expiry) {
    return { ok: false, orderNumber, message: t("almostExpired") };
  }

  const gatewayOrderId = `${orderNumber}-${order.payments.length + 1}`;
  const { data: attempt, error: insertError } = await admin
    .from("payments")
    .insert({
      order_id: order.id,
      gateway_order_id: gatewayOrderId,
      amount: order.total_amount,
      expires_at: expiry.expiresAt.toISOString(),
    })
    .select("id")
    .single();
  if (insertError) {
    // 23505: another pending attempt was created concurrently (double submit); retry.
    if (insertError.code === "23505") {
      return { ok: false, orderNumber, message: t("preparing") };
    }
    throw new Error(`preparePayment(insert): ${insertError.message}`);
  }

  const address = order.shipping_address_snapshot as { phone?: string } | null;
  try {
    const { token } = await createSnapTransaction({
      gatewayOrderId,
      grossAmount: order.total_amount,
      items: buildSnapItems(
        order.items.map((i) => ({
          variantId: i.variant_id ?? "deleted",
          name: i.product_name_snapshot,
          variantLabel: i.variant_label_snapshot,
          price: i.price_at_purchase,
          quantity: i.quantity,
        })),
        { courier: order.courier_code, service: order.courier_service, cost: order.shipping_cost },
        order.total_amount,
      ),
      customer: {
        firstName: customer.name,
        email: customer.email,
        // Profiles hold no phone; the recipient's number is the only one on file.
        phone: address?.phone,
      },
      expiry: { start: now, durationMinutes: expiry.durationMinutes },
      finishUrl: `${publicEnv.NEXT_PUBLIC_SITE_URL}/checkout/finish?order=${encodeURIComponent(orderNumber)}`,
    });
    await admin.from("payments").update({ snap_token: token }).eq("id", attempt.id);
    return { ok: true, orderNumber, token };
  } catch (snapError) {
    // Order and reservation stay; mark the attempt failed so it can be retried.
    await admin.from("payments").update({ status: "failure" }).eq("id", attempt.id);
    if (!(snapError instanceof MidtransError)) {
      log("error", "payment.prepare_failed", { orderNumber, message: errorMessage(snapError) });
    }
    return {
      ok: false,
      orderNumber,
      message:
        snapError instanceof MidtransError
          ? await serverError(`payment.${snapError.reason}`)
          : t("prepareFailed"),
    };
  }
}

/** Cancels the pending Midtrans attempt before the order is cancelled. */
export async function cancelPendingPaymentFor(orderId: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("payments")
    .select("gateway_order_id")
    .eq("order_id", orderId)
    .eq("status", "pending")
    .maybeSingle();
  if (error) throw new Error(`cancelPendingPaymentFor: ${error.message}`);
  return data ? cancelPendingAttempt(data.gateway_order_id) : true;
}
