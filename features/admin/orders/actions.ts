"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { applyMidtransTransaction } from "@/features/fulfillment/midtrans";
import { createShipmentForOrder } from "@/features/fulfillment/shipment";
import type { ActionState } from "@/lib/action-state";
import { dbErrorMessage } from "@/lib/db-errors";
import { errorMessage, log } from "@/lib/log";
import { getTransactionStatus } from "@/lib/midtrans/client";
import { getValidationT, serverError } from "@/lib/server-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ValidationT } from "@/lib/validation";

import { assertAdminAction } from "../guard";

const uuid = z.uuid();

async function orderNotFound(): Promise<ActionState> {
  return { status: "error", message: await serverError("db.order_not_found") };
}

/** Logs an admin action on the order timeline (source = system, unique key per event). */
async function recordEvent(orderId: string, type: "payment" | "shipping", value: string) {
  await createAdminClient()
    .from("order_status_history")
    .insert({
      order_id: orderId,
      status_type: type,
      status_value: value.slice(0, 30),
      source: "system",
      event_key: `admin:${value}:${orderId}:${Date.now()}`.slice(0, 150),
    });
}

async function guard(orderId: string): Promise<ActionState | null> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(orderId).success) return orderNotFound();
  return null;
}

const noteSchema = (t: ValidationT) =>
  z
    .string()
    .trim()
    .min(1, { error: t("noteRequired") })
    .max(2000, { error: t("noteMax", { max: 2000 }) });

/** Internal note: admin-only and immutable (audit trail). */
export async function addInternalNote(orderId: string, note: string): Promise<ActionState> {
  const denied = await guard(orderId);
  if (denied) return denied;
  const parsed = noteSchema(await getValidationT()).safeParse(note);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]!.message };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  // RLS: admins only, and admin_id must be the caller.
  const { error } = await supabase
    .from("order_internal_notes")
    .insert({ order_id: orderId, admin_id: claims!.claims.sub, note: parsed.data });
  if (error) return { status: "error", message: await dbErrorMessage(error) };

  refresh();
  const t = await getTranslations("Admin.orders.notes");
  return { status: "success", message: t("added") };
}

/** Recreates the Biteship order (idempotent); the fix for shipment_create_failed. */
export async function retryShipment(orderId: string): Promise<ActionState> {
  const denied = await guard(orderId);
  if (denied) return denied;
  const result = await createShipmentForOrder(orderId);
  refresh();
  const t = await getTranslations("Admin.orders");
  if (!result.ok) return { status: "error", message: t(`shipmentErrors.${result.reason}`) };
  return {
    status: "success",
    message: result.created ? t("notices.shipmentCreated") : t("notices.shipmentExists"),
  };
}

/** Clears the "needs attention" flag once handled (logged on the timeline). */
export async function resolveAttention(orderId: string): Promise<ActionState> {
  const denied = await guard(orderId);
  if (denied) return denied;

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("attention_reason")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return orderNotFound();
  const t = await getTranslations("Admin.orders.notices");
  if (!order.attention_reason) return { status: "success", message: t("nothingToResolve") };

  const { error } = await admin.from("orders").update({ attention_reason: null }).eq("id", orderId);
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  await recordEvent(
    orderId,
    order.attention_reason === "shipment_create_failed" ? "shipping" : "payment",
    `resolved:${order.attention_reason}`,
  );

  refresh();
  return { status: "success", message: t("resolved") };
}

/** Pulls the latest attempt's status from Midtrans (fallback for a missed webhook). */
export async function syncOrderPayment(orderId: string): Promise<ActionState> {
  const denied = await guard(orderId);
  if (denied) return denied;

  const { data: attempt } = await createAdminClient()
    .from("payments")
    .select("gateway_order_id")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const t = await getTranslations("Admin.orders.notices");
  if (!attempt) return { status: "error", message: t("noPayment") };

  try {
    const tx = await getTransactionStatus(attempt.gateway_order_id);
    if (!tx) return { status: "success", message: t("noPaymentMethod") };
    const result = await applyMidtransTransaction(tx);
    if (result.outcome === "paid" && result.needsShipment) {
      after(() =>
        createShipmentForOrder(result.orderId).catch((error) =>
          log("error", "shipment.create_threw", {
            orderId: result.orderId,
            message: errorMessage(error),
          }),
        ),
      );
    }
    refresh();
    const txStatus = tx.transaction_status;
    return {
      status: "success",
      message:
        result.outcome === "duplicate"
          ? t("paymentStatusRecorded", { status: txStatus })
          : t("paymentStatus", { status: txStatus }),
    };
  } catch (error) {
    log("error", "payment.sync_failed", { orderId, message: errorMessage(error) });
    return { status: "error", message: t("syncFailed") };
  }
}
