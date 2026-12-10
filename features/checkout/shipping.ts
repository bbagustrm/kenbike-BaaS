import "server-only";

import { getTranslations } from "next-intl/server";

import { BiteshipError, getRates } from "@/lib/biteship/client";
import type { ShippingRate } from "@/lib/biteship/types";
import { serverError } from "@/lib/server-error";
import { createAdminClient } from "@/lib/supabase/admin";
import type { createClient } from "@/lib/supabase/server";

import { toRateItems } from "./rate-items";

type UserClient = Awaited<ReturnType<typeof createClient>>;

export type ShippingQuote = { ok: true; rates: ShippingRate[] } | { ok: false; message: string };

/** Shipping origin area (store_settings is admin-readable only, hence service role). */
async function storeOriginAreaId(): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from("store_settings")
    .select("biteship_area_id")
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error(`store_settings: ${error.message}`);
  return data?.biteship_area_id ?? null;
}

/**
 * Shipping options for the user's cart to one of their addresses. Everything (address,
 * items, weight) is re-read from the DB, never from the client. Used for checkout rate
 * checks and re-validation when creating the order (M6).
 */
export async function quoteShipping(
  supabase: UserClient,
  addressId: string,
): Promise<ShippingQuote> {
  const [address, cart, origin] = await Promise.all([
    // RLS: only this user's addresses are readable.
    supabase.from("addresses").select("biteship_area_id").eq("id", addressId).maybeSingle(),
    supabase.from("cart_items").select(
      `quantity,
         variant:product_variants (price, weight_gram, length_cm, width_cm, height_cm,
           product:products (name))`,
    ),
    storeOriginAreaId(),
  ]);
  if (address.error) throw new Error(`addresses: ${address.error.message}`);
  if (cart.error) throw new Error(`cart_items: ${cart.error.message}`);

  const t = await getTranslations("Checkout.errors");
  if (!address.data) return { ok: false, message: await serverError("db.address_not_found") };
  if (!address.data.biteship_area_id) return { ok: false, message: t("needDistrict") };
  if (!origin) return { ok: false, message: t("noOrigin") };

  const items = toRateItems(
    cart.data.flatMap((row) =>
      row.variant
        ? [
            {
              name: row.variant.product?.name ?? "Barang",
              price: row.variant.price,
              quantity: row.quantity,
              weightGram: row.variant.weight_gram,
              lengthCm: row.variant.length_cm,
              widthCm: row.variant.width_cm,
              heightCm: row.variant.height_cm,
            },
          ]
        : [],
    ),
  );
  if (items.length === 0) return { ok: false, message: await serverError("db.cart_empty") };

  try {
    const rates = await getRates({
      originAreaId: origin,
      destinationAreaId: address.data.biteship_area_id,
      items,
    });
    if (rates.length === 0) {
      return { ok: false, message: t("noCourier") };
    }
    return { ok: true, rates };
  } catch (error) {
    if (error instanceof BiteshipError) {
      return { ok: false, message: await serverError(`shipping.${error.reason}`) };
    }
    throw error;
  }
}
