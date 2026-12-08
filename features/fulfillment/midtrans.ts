import "server-only";

import { mapMidtransStatus, paymentChannel } from "@/lib/midtrans/mapping";
import { log } from "@/lib/log";
import type { MidtransTransaction } from "@/lib/midtrans/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { opsAlert } from "@/lib/ops-alert";
import type { Database, Json } from "@/types/database.types";

type AttemptStatus = Database["public"]["Enums"]["payment_attempt_status"];

export type MidtransOutcome =
  | { outcome: "ignored"; reason: string }
  | { outcome: "duplicate" }
  | { outcome: "amount_mismatch"; orderId: string }
  | { outcome: "updated"; orderId: string }
  /** The order just got paid: create the shipment (see createShipmentForOrder). */
  | { outcome: "paid"; orderId: string; needsShipment: boolean };

/** Final attempt statuses: late notifications must not downgrade them. */
const FINAL: ReadonlySet<AttemptStatus> = new Set(["settlement", "capture", "refund"]);

/**
 * Applies one Midtrans transaction (from the webhook OR the Status API) to the DB.
 * Webhook callers must have verified the signature. Idempotent: each event is recorded
 * once in order_status_history (source, event_key). Flow: docs/PRD.md §3.6 step 6 and
 * §3.4 (late payment).
 */
export async function applyMidtransTransaction(tx: MidtransTransaction): Promise<MidtransOutcome> {
  const admin = createAdminClient();

  const { data: payment, error } = await admin
    .from("payments")
    .select("id, order_id, amount, status")
    .eq("gateway_order_id", tx.order_id)
    .maybeSingle();
  if (error) throw new Error(`payments: ${error.message}`);
  if (!payment) return { outcome: "ignored", reason: "unknown order_id" };

  const mapping = mapMidtransStatus(tx.transaction_status, tx.fraud_status);
  if (!mapping) return { outcome: "ignored", reason: `status ${tx.transaction_status}` };

  // Idempotency: unique (source, event_key); duplicates are no-ops.
  const eventKey = [
    tx.transaction_id ?? tx.order_id,
    tx.transaction_status,
    tx.status_code,
    tx.settlement_time ?? "",
  ]
    .join(":")
    .slice(0, 150);
  const { data: inserted, error: historyError } = await admin
    .from("order_status_history")
    .upsert(
      {
        order_id: payment.order_id,
        status_type: "payment",
        status_value: tx.transaction_status.slice(0, 30),
        source: "midtrans",
        event_key: eventKey,
        raw_payload: tx as unknown as Json,
      },
      { onConflict: "source,event_key", ignoreDuplicates: true },
    )
    .select("id");
  if (historyError) throw new Error(`order_status_history: ${historyError.message}`);
  if (!inserted || inserted.length === 0) return { outcome: "duplicate" };

  // The amount must exactly match the attempt we created.
  if (Math.round(Number(tx.gross_amount)) !== payment.amount) {
    await flagAttention(payment.order_id, "amount_mismatch");
    log("error", "payment.amount_mismatch", {
      gatewayOrderId: tx.order_id,
      received: tx.gross_amount,
      expected: payment.amount,
    });
    return { outcome: "amount_mismatch", orderId: payment.order_id };
  }

  if (!(FINAL.has(payment.status) && !FINAL.has(mapping.attempt))) {
    const { error: updateError } = await admin
      .from("payments")
      .update({
        status: mapping.attempt,
        gateway_transaction_id: tx.transaction_id ?? null,
        payment_type: tx.payment_type?.slice(0, 30) ?? null,
        payment_channel: paymentChannel(tx),
        raw_response: tx as unknown as Json,
      })
      .eq("id", payment.id);
    if (updateError) throw new Error(`payments(update): ${updateError.message}`);
  }

  if (mapping.order === "paid") {
    // Another attempt is already paid: double payment, needs a manual refund.
    const { count } = await admin
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("order_id", payment.order_id)
      .in("status", ["settlement", "capture"])
      .neq("id", payment.id);
    if ((count ?? 0) > 0) {
      await flagAttention(payment.order_id, "duplicate_payment");
      return { outcome: "updated", orderId: payment.order_id };
    }

    const { data: order, error: confirmError } = await admin.rpc("confirm_payment", {
      p_order_id: payment.order_id,
    });
    if (confirmError) throw new Error(`confirm_payment: ${confirmError.message}`);
    await admin.from("order_status_history").upsert(
      {
        order_id: payment.order_id,
        status_type: "payment",
        status_value: "paid",
        source: "system",
        event_key: `paid:${payment.order_id}`,
      },
      { onConflict: "source,event_key", ignoreDuplicates: true },
    );
    return {
      outcome: "paid",
      orderId: payment.order_id,
      // Late payment without stock: the admin decides (refund); don't ship.
      needsShipment: order.attention_reason !== "late_payment_out_of_stock",
    };
  }

  if (mapping.order === "refunded") {
    // Refund from the Midtrans dashboard (card/e-wallet) on a paid or cancelled
    // (awaiting refund) order: finish it, including the refund record.
    await admin
      .from("orders")
      .update({ payment_status: "refunded" })
      .eq("id", payment.order_id)
      .in("payment_status", ["paid", "refund_pending"]);
    await admin
      .from("refunds")
      .update({
        status: "completed",
        processed_at: new Date().toISOString(),
        note: "Refund diproses lewat Midtrans",
      })
      .eq("order_id", payment.order_id)
      .neq("status", "completed");
  }

  return { outcome: "updated", orderId: payment.order_id };
}

/** Flags an order as "needs attention" without overwriting an existing reason. */
export async function flagAttention(
  orderId: string,
  reason: Database["public"]["Enums"]["attention_reason"],
) {
  const { data } = await createAdminClient()
    .from("orders")
    .update({ attention_reason: reason })
    .eq("id", orderId)
    .is("attention_reason", null)
    .select("order_number")
    .maybeSingle();
  // Only when the flag is newly set (not if another reason exists).
  if (data) await opsAlert("Pesanan perlu tindakan", { order: data.order_number, reason });
}
