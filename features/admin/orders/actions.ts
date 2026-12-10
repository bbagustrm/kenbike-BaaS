"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { applyMidtransTransaction } from "@/features/fulfillment/midtrans";
import { createShipmentForOrder } from "@/features/fulfillment/shipment";
import type { ActionState } from "@/lib/action-state";
import { dbErrorMessage } from "@/lib/db-errors";
import { errorMessage, log } from "@/lib/log";
import { getTransactionStatus } from "@/lib/midtrans/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { assertAdminAction } from "../guard";

const uuid = z.uuid();
const INVALID: ActionState = { status: "error", message: "Pesanan tidak ditemukan." };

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
  return uuid.safeParse(orderId).success ? null : INVALID;
}

const noteSchema = z
  .string()
  .trim()
  .min(1, { error: "Catatan tidak boleh kosong" })
  .max(2000, { error: "Catatan maksimal 2000 karakter" });

/** Internal note: admin-only and immutable (audit trail). */
export async function addInternalNote(orderId: string, note: string): Promise<ActionState> {
  const denied = await guard(orderId);
  if (denied) return denied;
  const parsed = noteSchema.safeParse(note);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Catatan tidak valid." };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  // RLS: admins only, and admin_id must be the caller.
  const { error } = await supabase
    .from("order_internal_notes")
    .insert({ order_id: orderId, admin_id: claims!.claims.sub, note: parsed.data });
  if (error) return { status: "error", message: await dbErrorMessage(error) };

  refresh();
  return { status: "success", message: "Catatan ditambahkan." };
}

/** Recreates the Biteship order (idempotent); the fix for shipment_create_failed. */
export async function retryShipment(orderId: string): Promise<ActionState> {
  const denied = await guard(orderId);
  if (denied) return denied;
  const result = await createShipmentForOrder(orderId);
  refresh();
  if (!result.ok) return { status: "error", message: result.message };
  return {
    status: "success",
    message: result.created ? "Pengiriman berhasil dibuat." : "Pengiriman sudah ada sebelumnya.",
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
  if (!order) return INVALID;
  if (!order.attention_reason)
    return { status: "success", message: "Tidak ada yang perlu ditangani." };

  const { error } = await admin.from("orders").update({ attention_reason: null }).eq("id", orderId);
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  await recordEvent(
    orderId,
    order.attention_reason === "shipment_create_failed" ? "shipping" : "payment",
    `resolved:${order.attention_reason}`,
  );

  refresh();
  return { status: "success", message: "Tanda perlu tindakan dihapus." };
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
  if (!attempt) return { status: "error", message: "Order ini belum punya pembayaran." };

  try {
    const tx = await getTransactionStatus(attempt.gateway_order_id);
    if (!tx) return { status: "success", message: "Pembeli belum memilih metode pembayaran." };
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
    return {
      status: "success",
      message:
        result.outcome === "duplicate"
          ? `Status Midtrans: ${tx.transaction_status} (sudah tercatat).`
          : `Status Midtrans: ${tx.transaction_status}.`,
    };
  } catch (error) {
    log("error", "payment.sync_failed", { orderId, message: errorMessage(error) });
    return { status: "error", message: "Gagal menghubungi Midtrans." };
  }
}
