"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { applyMidtransTransaction } from "@/features/fulfillment/midtrans";
import { createShipmentForOrder } from "@/features/fulfillment/shipment";
import { getCurrentUser } from "@/lib/auth/session";
import { dbErrorMessage } from "@/lib/db-errors";
import { errorMessage, log } from "@/lib/log";
import { getTransactionStatus } from "@/lib/midtrans/client";
import { rateLimit } from "@/lib/rate-limit";
import { serverError } from "@/lib/server-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { cancelPendingPaymentFor, type PaymentResult, preparePayment } from "./payment";
import { quoteShipping, type ShippingQuote } from "./shipping";

function paymentCustomer(user: { fullName: string | null; email: string | null }) {
  return {
    name: user.fullName ?? user.email ?? "Pelanggan KenBike",
    email: user.email ?? undefined,
  };
}

/** Shipping rates for the cart to the chosen address (from the checkout page). */
export async function getShippingRates(addressId: string): Promise<ShippingQuote> {
  if (!z.uuid().safeParse(addressId).success) {
    return { ok: false, message: await serverError("db.address_not_found") };
  }
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: await serverError("sessionExpired") };
  if (!(await rateLimit("shippingRates", user.id))) {
    return { ok: false, message: await serverError("rateLimited") };
  }

  try {
    return await quoteShipping(await createClient(), addressId);
  } catch (error) {
    log("error", "checkout.shipping_rates_failed", { addressId, message: errorMessage(error) });
    const t = await getTranslations("Checkout.errors");
    return { ok: false, message: t("shippingFailed") };
  }
}

const checkoutSchema = z.object({
  addressId: z.uuid(),
  courierCode: z.string().trim().min(1).max(50),
  serviceCode: z.string().trim().min(1).max(50),
  note: z.string().trim().max(500).optional(),
  /** Total the buyer saw; rejected if it differs from the server's. */
  expectedTotal: z.number().int().nonnegative(),
});

type CheckoutResult =
  PaymentResult | { ok: false; reason: "total_changed" | "rate_unavailable"; message: string };

/** The user's just-created pending order (treated as a double submit). */
const DUPLICATE_WINDOW_MS = 2 * 60_000;

/**
 * Core checkout (docs/PRD.md §3.6 steps 2–3): recompute shipping and total on the
 * server → create_order (service role, profile_id from the session) → prepare Snap.
 */
export async function createOrderAndPay(input: unknown): Promise<CheckoutResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: await serverError("sessionExpired") };
  const t = await getTranslations("Checkout.errors");
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("invalid") };
  if (!(await rateLimit("checkout", user.id)))
    return { ok: false, message: await serverError("rateLimited") };
  const { addressId, courierCode, serviceCode, note, expectedTotal } = parsed.data;

  const supabase = await createClient();
  const customer = paymentCustomer(user);

  // Shipping is re-quoted from Biteship; client numbers are not used.
  const quote = await quoteShipping(supabase, addressId);
  if (!quote.ok) {
    // An empty cart may mean a previous click already created the order.
    const recent = await recentPendingOrder(user.id);
    if (recent) return preparePayment(recent, customer, { reuse: true });
    return { ok: false, message: quote.message };
  }
  const rate = quote.rates.find(
    (r) => r.courierCode === courierCode && r.serviceCode === serviceCode,
  );
  if (!rate) {
    return {
      ok: false,
      reason: "rate_unavailable",
      message: t("rateUnavailable"),
    };
  }

  const subtotal = await cartSubtotal(supabase);
  if (subtotal + rate.price !== expectedTotal) {
    return {
      ok: false,
      reason: "total_changed",
      message: t("totalChanged"),
    };
  }

  const { data: order, error } = await createAdminClient().rpc("create_order", {
    p_profile_id: user.id,
    p_address_id: addressId,
    p_courier_code: courierCode,
    p_courier_service: serviceCode,
    p_shipping_cost: rate.price,
    p_customer_note: note || undefined,
  });
  if (error) {
    if (error.message === "cart_empty") {
      const recent = await recentPendingOrder(user.id);
      if (recent) return preparePayment(recent, customer, { reuse: true });
    }
    if (error.message === "insufficient_stock") {
      return {
        ok: false,
        message: error.details
          ? t("insufficientStock", { sku: error.details })
          : await serverError("db.insufficient_stock"),
      };
    }
    return { ok: false, message: await dbErrorMessage(error) };
  }

  refresh();
  return preparePayment(order.id, customer, { reuse: true });
}

async function cartSubtotal(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase
    .from("cart_items")
    .select("quantity, variant:product_variants (price)");
  if (error) throw new Error(`cartSubtotal: ${error.message}`);
  return data.reduce((sum, row) => sum + (row.variant?.price ?? 0) * row.quantity, 0);
}

async function recentPendingOrder(profileId: string): Promise<string | null> {
  const { data } = await createAdminClient()
    .from("orders")
    .select("id")
    .eq("profile_id", profileId)
    .eq("payment_status", "pending_payment")
    .gte("created_at", new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

/** The signed-in user's order by order number (RLS). */
async function myOrderId(orderNumber: string): Promise<string | null> {
  if (!/^[A-Z0-9-]{1,30}$/.test(orderNumber)) return null;
  const { data } = await (
    await createClient()
  )
    .from("orders")
    .select("id")
    .eq("order_number", orderNumber)
    .maybeSingle();
  return data?.id ?? null;
}

/**
 * Pays a pending order: `changeMethod` false reopens the still-valid Snap; true
 * cancels the old attempt and creates a new one (§3.6 step 8).
 */
export async function payOrder(orderNumber: string, changeMethod = false): Promise<PaymentResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: await serverError("sessionExpired") };
  if (!(await rateLimit("payOrder", user.id)))
    return { ok: false, message: await serverError("rateLimited") };
  const orderId = await myOrderId(orderNumber);
  if (!orderId) return { ok: false, message: await serverError("db.order_not_found") };

  const result = await preparePayment(orderId, paymentCustomer(user), { reuse: !changeMethod });
  refresh();
  return result;
}

/** Cancels an unpaid order: cancel the Midtrans attempt → cancel_order RPC. */
export async function cancelMyOrder(
  orderNumber: string,
): Promise<{ status: "success" | "error"; message: string }> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  const orderId = await myOrderId(orderNumber);
  if (!orderId) return { status: "error", message: await serverError("db.order_not_found") };
  const t = await getTranslations("Checkout.errors");

  try {
    if (!(await cancelPendingPaymentFor(orderId))) {
      return { status: "error", message: t("alreadyPaid") };
    }
  } catch (error) {
    log("error", "checkout.cancel_failed", { orderNumber, message: errorMessage(error) });
    return { status: "error", message: t("cancelFailed") };
  }

  // The RPC checks ownership (auth.uid()) and pending_payment status.
  const { error } = await (await createClient()).rpc("cancel_order", { p_order_id: orderId });
  if (error) return { status: "error", message: await dbErrorMessage(error) };

  refresh();
  return { status: "success", message: t("cancelled") };
}

/**
 * Asks Midtrans (Status API) for the latest attempt's status and applies it like the
 * webhook does. A fallback for late webhooks, and lets local dev without a tunnel
 * reach "Lunas".
 */
export async function syncPaymentStatus(orderNumber: string): Promise<{ changed: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { changed: false };
  if (!(await rateLimit("syncPayment", user.id))) return { changed: false };
  const orderId = await myOrderId(orderNumber);
  if (!orderId) return { changed: false };

  const { data: attempt } = await createAdminClient()
    .from("payments")
    .select("gateway_order_id")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!attempt) return { changed: false };

  try {
    const tx = await getTransactionStatus(attempt.gateway_order_id);
    if (!tx) return { changed: false };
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
    const changed = result.outcome === "paid" || result.outcome === "updated";
    if (changed) refresh();
    return { changed };
  } catch (error) {
    log("error", "payment.sync_failed", { orderNumber, message: errorMessage(error) });
    return { changed: false };
  }
}
