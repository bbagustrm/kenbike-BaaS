import type { Database } from "@/types/database.types";

type PaymentStatus = Database["public"]["Enums"]["payment_status"];
type ShippingStatus = Database["public"]["Enums"]["shipping_status"];

export type Tone = "neutral" | "warning" | "info" | "success" | "danger";

/** Combined (payment + shipping) status shown to buyers; worded by OrderStatus.status.<code>. */
export type OrderStatusCode =
  | "pending_payment"
  | "expired"
  | "cancelled"
  | "failed"
  | "refund_pending"
  | "refunded"
  | "processing"
  | "shipped"
  | "delivered"
  | "returned"
  | "shipping_cancelled";

export type OrderStatus = { code: OrderStatusCode; tone: Tone };

export function orderDisplayStatus(
  payment: PaymentStatus,
  shipping: ShippingStatus | null,
): OrderStatus {
  switch (payment) {
    case "pending_payment":
      return { code: "pending_payment", tone: "warning" };
    case "expired":
      return { code: "expired", tone: "neutral" };
    case "cancelled":
      return { code: "cancelled", tone: "neutral" };
    case "failed":
      return { code: "failed", tone: "danger" };
    case "refund_pending":
      return { code: "refund_pending", tone: "warning" };
    case "refunded":
      return { code: "refunded", tone: "neutral" };
    case "paid":
      switch (shipping) {
        case "shipped":
          return { code: "shipped", tone: "info" };
        case "delivered":
          return { code: "delivered", tone: "success" };
        case "returned":
          return { code: "returned", tone: "danger" };
        case "cancelled":
          return { code: "shipping_cancelled", tone: "danger" };
        default:
          return { code: "processing", tone: "info" };
      }
  }
}

/** Order history filters (value = `?status=`), worded by OrderStatus.filter.<value>. */
export const ORDER_FILTERS = ["unpaid", "processing", "shipped", "done", "cancelled"] as const;

export type OrderFilter = (typeof ORDER_FILTERS)[number];

export function parseOrderFilter(value: string | undefined): OrderFilter | undefined {
  return ORDER_FILTERS.find((filter) => filter === value);
}

/** PostgREST condition (`or(...)`) per filter. */
export const ORDER_FILTER_QUERY: Record<OrderFilter, string> = {
  unpaid: "payment_status.eq.pending_payment",
  processing: "and(payment_status.eq.paid,shipping_status.in.(pending,processing))",
  shipped: "and(payment_status.eq.paid,shipping_status.eq.shipped)",
  done: "and(payment_status.eq.paid,shipping_status.eq.delivered)",
  cancelled:
    "payment_status.in.(cancelled,expired,failed,refund_pending,refunded),shipping_status.in.(cancelled,returned)",
};

type HistoryRow = {
  status_type: string;
  status_value: string;
  source: string;
  created_at: string;
};

/** Friendly history event, worded by OrderStatus.timeline.<code>. */
export type TimelineCode =
  | "orderCreated"
  | "paymentReceived"
  | "paymentExpired"
  | "orderCancelled"
  | "refundPending"
  | "refunded"
  | "packing"
  | "confirmed"
  | "allocated"
  | "pickingUp"
  | "picked"
  | "droppingOff"
  | "onHold"
  | "delivered"
  | "returnInTransit"
  | "returned"
  | "shippingCancelled"
  | "rejected";

type TimelineEvent = { code: TimelineCode; tone: Tone };

export type TimelineEntry = TimelineEvent & { at: string };

const PAYMENT_EVENTS: Record<string, TimelineEvent> = {
  pending_payment: { code: "orderCreated", tone: "neutral" },
  paid: { code: "paymentReceived", tone: "success" },
  expired: { code: "paymentExpired", tone: "neutral" },
  cancelled: { code: "orderCancelled", tone: "neutral" },
  refund_pending: { code: "refundPending", tone: "warning" },
  refunded: { code: "refunded", tone: "neutral" },
};

const SHIPPING_EVENTS: Record<string, TimelineEvent> = {
  processing: { code: "packing", tone: "info" },
  confirmed: { code: "confirmed", tone: "info" },
  allocated: { code: "allocated", tone: "info" },
  picking_up: { code: "pickingUp", tone: "info" },
  picked: { code: "picked", tone: "info" },
  dropping_off: { code: "droppingOff", tone: "info" },
  on_hold: { code: "onHold", tone: "warning" },
  delivered: { code: "delivered", tone: "success" },
  return_in_transit: { code: "returnInTransit", tone: "danger" },
  returned: { code: "returned", tone: "danger" },
  cancelled: { code: "shippingCancelled", tone: "danger" },
  rejected: { code: "rejected", tone: "danger" },
};

/** Event for a history row; null = hidden technical event. */
function eventFor(row: HistoryRow): TimelineEvent | null {
  if (row.status_type === "payment") {
    // Midtrans attempt rows are technical detail; only the system's are shown.
    return row.source === "system" ? (PAYMENT_EVENTS[row.status_value] ?? null) : null;
  }
  return SHIPPING_EVENTS[row.status_value] ?? null;
}

/** Order timeline: chronological, technical events filtered, consecutive duplicates merged. */
export function buildTimeline(rows: readonly HistoryRow[]): TimelineEntry[] {
  const sorted = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const out: TimelineEntry[] = [];
  for (const row of sorted) {
    const event = eventFor(row);
    if (!event || out.at(-1)?.code === event.code) continue;
    out.push({ ...event, at: row.created_at });
  }
  return out;
}
