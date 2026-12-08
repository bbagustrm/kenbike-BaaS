import type { Database } from "@/types/database.types";

import type { SnapItem } from "./types";

type AttemptStatus = Database["public"]["Enums"]["payment_attempt_status"];
type PaymentStatus = Database["public"]["Enums"]["payment_status"];

/**
 * Midtrans transaction status → attempt status (`payments.status`) and, where relevant,
 * order status. `order: null` leaves the order unchanged: a failed/denied/cancelled
 * attempt doesn't fail the order since the buyer can pay again; cron handles expiry.
 */
export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string,
): { attempt: AttemptStatus; order: PaymentStatus | null } | null {
  switch (transactionStatus) {
    case "capture":
      if (fraudStatus === "challenge") return { attempt: "pending", order: null };
      if (fraudStatus === "deny") return { attempt: "deny", order: null };
      return { attempt: "capture", order: "paid" };
    case "settlement":
      return { attempt: "settlement", order: "paid" };
    case "pending":
      return { attempt: "pending", order: null };
    case "deny":
      return { attempt: "deny", order: null };
    case "cancel":
      return { attempt: "cancel", order: null };
    case "expire":
      return { attempt: "expire", order: null };
    case "failure":
      return { attempt: "failure", order: null };
    case "refund":
    case "partial_refund":
      return { attempt: "refund", order: "refunded" };
    default:
      return null;
  }
}

const NAME_MAX = 50;
const ID_MAX = 50;

/**
 * Snap `item_details` from the order lines plus shipping as its own item. Throws if
 * the sum differs from the total (Midtrans would reject it).
 */
export function buildSnapItems(
  lines: readonly {
    variantId: string;
    name: string;
    variantLabel: string | null;
    price: number;
    quantity: number;
  }[],
  shipping: { courier: string; service: string; cost: number },
  grossAmount: number,
): SnapItem[] {
  const truncate = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  const items: SnapItem[] = lines.map((l) => ({
    id: truncate(l.variantId, ID_MAX),
    name: truncate(l.variantLabel ? `${l.name} (${l.variantLabel})` : l.name, NAME_MAX),
    price: l.price,
    quantity: l.quantity,
  }));
  if (shipping.cost > 0) {
    items.push({
      id: "SHIPPING",
      name: truncate(
        `Ongkir ${shipping.courier.toUpperCase()} ${shipping.service.toUpperCase()}`,
        NAME_MAX,
      ),
      price: shipping.cost,
      quantity: 1,
    });
  }
  const sum = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  if (sum !== grossAmount) {
    throw new Error(`buildSnapItems: jumlah item ${sum} ≠ total ${grossAmount}`);
  }
  return items;
}

const MINUTE = 60_000;
/** Snap always ends ≥ 15 minutes before the order expires (docs/PRD.md §3.4). */
export const PAYMENT_BUFFER_MS = 15 * MINUTE;
const MAX_ATTEMPT_MS = 23 * 60 * MINUTE + 45 * MINUTE;
/** Minimum payment window for a new attempt. */
export const MIN_ATTEMPT_MS = 5 * MINUTE;

/**
 * Deadline for a new payment attempt: MIN(now + 23h45m, order.expires_at − 15m),
 * floored to the minute. Null if too little time is left.
 */
export function paymentAttemptExpiry(
  now: Date,
  orderExpiresAt: Date,
): { expiresAt: Date; durationMinutes: number } | null {
  const end = Math.min(
    now.getTime() + MAX_ATTEMPT_MS,
    orderExpiresAt.getTime() - PAYMENT_BUFFER_MS,
  );
  const durationMinutes = Math.floor((end - now.getTime()) / MINUTE);
  if (durationMinutes * MINUTE < MIN_ATTEMPT_MS) return null;
  return { expiresAt: new Date(now.getTime() + durationMinutes * MINUTE), durationMinutes };
}

/** Midtrans time format: "YYYY-MM-DD HH:mm:ss +0000" (UTC). */
export function midtransTime(date: Date): string {
  return `${date.toISOString().slice(0, 19).replace("T", " ")} +0000`;
}

/** Payment channel for display/reporting, e.g. "bca", "permata", "indomaret", "gopay". */
export function paymentChannel(tx: {
  payment_type?: string;
  va_numbers?: { bank?: string }[];
  permata_va_number?: string;
  store?: string;
  issuer?: string;
  acquirer?: string;
  bank?: string;
}): string | null {
  const channel =
    tx.va_numbers?.[0]?.bank ??
    (tx.permata_va_number ? "permata" : undefined) ??
    tx.store ??
    tx.issuer ??
    tx.acquirer ??
    tx.bank ??
    tx.payment_type;
  return channel ? channel.toLowerCase().slice(0, 30) : null;
}
