"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";

import { localized } from "@/i18n/content";
import { dbErrorMessage } from "@/lib/db-errors";
import { pickPrimaryImage } from "@/lib/product-images";
import { serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";
import { variantLabelFromRows } from "@/lib/variant-options";

import { MAX_CART_LINES, MAX_PER_ITEM } from "./items";
import type { CartItem, CartLine, CartResult } from "./types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const itemsSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(MAX_PER_ITEM) }))
  .max(MAX_CART_LINES);

async function notLoggedIn(): Promise<CartResult> {
  return { status: "error", message: await serverError("sessionExpired") };
}

/**
 * Enriches items with current product and stock data. Variants no longer visible
 * (inactive/deleted) are dropped. Keeps the order of `items`.
 */
async function resolveLines(supabase: Supabase, items: CartItem[]): Promise<CartLine[]> {
  if (items.length === 0) return [];
  const ids = items.map((i) => i.variantId);
  const locale = await getLocale();

  const [variants, availability] = await Promise.all([
    supabase
      .from("product_variants")
      .select(
        `id, sku, price,
         product:products (name, name_en, slug, is_preorder, preorder_days,
           images:product_images (storage_path, sort_order, variant_id)),
         option_values:product_variant_options (
           value:product_option_values (value, sort_order, option:product_options (sort_order)))`,
      )
      .in("id", ids),
    supabase.rpc("get_variant_availability", { variant_ids: ids }),
  ]);
  if (variants.error) throw new Error(`cart variants: ${variants.error.message}`);
  if (availability.error) throw new Error(`cart availability: ${availability.error.message}`);

  const stock = new Map(availability.data.map((a) => [a.variant_id, a.available]));
  const byId = new Map(variants.data.map((v) => [v.id, v]));

  return items.flatMap((item) => {
    const v = byId.get(item.variantId);
    if (!v?.product) return [];
    const image = pickPrimaryImage(v.product.images, v.id);
    return [
      {
        ...item,
        productName: localized(locale, v.product.name, v.product.name_en),
        slug: v.product.slug,
        variantLabel: variantLabelFromRows(v.option_values),
        sku: v.sku,
        price: v.price,
        imagePath: image?.storage_path ?? null,
        available: stock.get(v.id) ?? 0,
        preorderDays: v.product.is_preorder ? v.product.preorder_days : null,
      },
    ];
  });
}

async function readUserItems(supabase: Supabase): Promise<CartItem[]> {
  const { data, error } = await supabase
    .from("cart_items")
    .select("variant_id, quantity")
    .order("created_at");
  if (error) throw new Error(`cart_items: ${error.message}`);
  return data.map((r) => ({ variantId: r.variant_id, quantity: r.quantity }));
}

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

async function userLines(supabase: Supabase): Promise<CartResult> {
  return { status: "success", lines: await resolveLines(supabase, await readUserItems(supabase)) };
}

// ------------------------------------------------------------------
// Guests: the cart lives in localStorage; the server only enriches it.
// ------------------------------------------------------------------

export async function getGuestCartLines(input: unknown): Promise<CartResult> {
  const parsed = itemsSchema.safeParse(input);
  if (!parsed.success) {
    const t = await getTranslations("Cart.notices");
    return { status: "error", message: t("invalidItems"), lines: [] };
  }
  const supabase = await createClient();
  return { status: "success", lines: await resolveLines(supabase, parsed.data) };
}

// ------------------------------------------------------------------
// Signed-in users: the cart lives in cart_items (RLS: own rows only).
// ------------------------------------------------------------------

export async function getUserCart(): Promise<CartResult> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  return userLines(supabase);
}

/**
 * Called once after sign-in when the guest cart has items. A non-empty DB cart is
 * kept; an empty one receives the guest cart.
 */
export async function syncGuestCart(
  input: unknown,
): Promise<CartResult & { outcome?: "adopted" | "kept" }> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  const parsed = itemsSchema.safeParse(input);
  const items = parsed.success ? parsed.data : [];

  const { data: outcome, error } = await supabase.rpc("merge_guest_cart", {
    items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  return { ...(await userLines(supabase)), outcome: outcome === "adopted" ? "adopted" : "kept" };
}

const changeSchema = z.object({
  variantId: z.uuid(),
  quantity: z.number().int().min(0).max(MAX_PER_ITEM),
});

/**
 * Adds to (`mode: "add"`) or sets (`mode: "set"`) a variant's quantity in the DB cart,
 * capped by available stock and MAX_PER_ITEM; 0 in set mode removes it.
 */
export async function changeUserCart(input: unknown, mode: "add" | "set"): Promise<CartResult> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  const t = await getTranslations("Cart.notices");
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: t("invalidQuantity") };
  const { variantId, quantity } = parsed.data;

  const { data: existing, error: readError } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("variant_id", variantId)
    .maybeSingle();
  if (readError) return { status: "error", message: await dbErrorMessage(readError) };

  const wanted = mode === "add" ? (existing?.quantity ?? 0) + quantity : quantity;
  if (wanted <= 0) {
    if (existing) {
      const { error } = await supabase.from("cart_items").delete().eq("id", existing.id);
      if (error) return { status: "error", message: await dbErrorMessage(error) };
    }
    return userLines(supabase);
  }

  const { data: availability, error: stockError } = await supabase.rpc("get_variant_availability", {
    variant_ids: [variantId],
  });
  if (stockError) return { status: "error", message: await dbErrorMessage(stockError) };
  const available = availability[0]?.available ?? 0;
  if (available <= 0) return { status: "error", message: t("soldOut") };

  const next = Math.min(wanted, available, MAX_PER_ITEM);
  let message: string | undefined;
  if (next < wanted) {
    message =
      next === MAX_PER_ITEM
        ? t("maxPerItem", { max: MAX_PER_ITEM })
        : t("stockLeft", { count: available });
  }

  if (existing) {
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: next })
      .eq("id", existing.id);
    if (error) return { status: "error", message: await dbErrorMessage(error) };
  } else {
    const { count } = await supabase
      .from("cart_items")
      .select("id", { count: "exact", head: true });
    if ((count ?? 0) >= MAX_CART_LINES) {
      return { status: "error", message: t("maxLines", { max: MAX_CART_LINES }) };
    }
    const { data: cartId, error: cartError } = await supabase.rpc("get_or_create_cart");
    if (cartError) return { status: "error", message: await dbErrorMessage(cartError) };
    const { error } = await supabase
      .from("cart_items")
      .insert({ cart_id: cartId, variant_id: variantId, quantity: next });
    if (error) return { status: "error", message: await dbErrorMessage(error) };
  }

  return { ...(await userLines(supabase)), message };
}

/**
 * "Buy again": adds a past order's items to the cart at current prices, skipping
 * variants that are discontinued or sold out.
 */
export async function addOrderItemsToCart(orderNumber: string): Promise<CartResult> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  if (!/^[A-Z0-9-]{1,30}$/.test(orderNumber)) {
    return { status: "error", message: await serverError("db.order_not_found") };
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select("items:order_items (variant_id, quantity)")
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (!order) return { status: "error", message: await serverError("db.order_not_found") };

  let added = 0;
  for (const item of order.items) {
    const result = await changeUserCart(
      { variantId: item.variant_id, quantity: Math.min(item.quantity, MAX_PER_ITEM) },
      "add",
    );
    if (result.status === "success") added++;
  }
  const skipped = order.items.length - added;

  const lines = await userLines(supabase);
  const t = await getTranslations("Cart.notices");
  if (added === 0) return { ...lines, status: "error", message: t("orderUnavailable") };
  return {
    ...lines,
    message: skipped > 0 ? t("orderPartlyAdded", { added, skipped }) : t("orderAdded"),
  };
}
