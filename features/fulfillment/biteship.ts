import "server-only";

import { canAdvanceShipping, mapBiteshipStatus } from "@/lib/biteship/mapping";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

/** Biteship webhook payload (order.status / order.waybill_id / order.price). */
export type BiteshipEvent = {
  event?: string;
  order_id?: string;
  status?: string;
  courier_waybill_id?: string | null;
  courier_tracking_id?: string | null;
  courier_link?: string | null;
  updated_at?: string;
};

export type BiteshipOutcome = "ignored" | "duplicate" | "updated";

/**
 * Applies a Biteship webhook event: updates the waybill and shipment status.
 * Idempotent (order_status_history) and forward-only (older events are ignored).
 */
export async function applyBiteshipEvent(event: BiteshipEvent): Promise<BiteshipOutcome> {
  if (!event.order_id) return "ignored";
  const admin = createAdminClient();

  const { data: shipment, error } = await admin
    .from("shipments")
    .select("id, order_id, waybill_id, order:orders (shipping_status)")
    .eq("biteship_order_id", event.order_id)
    .maybeSingle();
  if (error) throw new Error(`shipments: ${error.message}`);
  if (!shipment) return "ignored";

  const status = event.status ? mapBiteshipStatus(event.status) : null;
  const eventKey = [
    event.order_id,
    event.event ?? "event",
    event.status ?? "",
    event.courier_waybill_id ?? "",
    event.updated_at ?? "",
  ]
    .join(":")
    .slice(0, 150);
  const { data: inserted, error: historyError } = await admin
    .from("order_status_history")
    .upsert(
      {
        order_id: shipment.order_id,
        status_type: "shipping",
        status_value: (event.status ?? event.event ?? "event").slice(0, 30),
        source: "biteship",
        event_key: eventKey,
        raw_payload: event as unknown as Json,
      },
      { onConflict: "source,event_key", ignoreDuplicates: true },
    )
    .select("id");
  if (historyError) throw new Error(`order_status_history: ${historyError.message}`);
  if (!inserted || inserted.length === 0) return "duplicate";

  const tracking: { waybill_id?: string; tracking_id?: string; tracking_url?: string } = {};
  if (event.courier_waybill_id && event.courier_waybill_id !== shipment.waybill_id) {
    tracking.waybill_id = event.courier_waybill_id.slice(0, 100);
  }
  if (event.courier_tracking_id) tracking.tracking_id = event.courier_tracking_id.slice(0, 100);
  if (event.courier_link?.startsWith("https://")) tracking.tracking_url = event.courier_link;
  if (Object.keys(tracking).length > 0) {
    await admin.from("shipments").update(tracking).eq("id", shipment.id);
  }

  const current = shipment.order?.shipping_status ?? null;
  if (status && canAdvanceShipping(current, status)) {
    await admin.from("orders").update({ shipping_status: status }).eq("id", shipment.order_id);
    if (status === "delivered") {
      await admin
        .from("shipments")
        .update({ actual_delivery_date: new Date().toISOString() })
        .eq("id", shipment.id);
    }
  }
  return "updated";
}
