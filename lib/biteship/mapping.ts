import type { Database } from "@/types/database.types";

import type { Area, BiteshipArea, BiteshipPricing, ShippingDuration, ShippingRate } from "./types";

type ShippingStatus = Database["public"]["Enums"]["shipping_status"];

export function toArea(area: BiteshipArea): Area {
  return {
    id: area.id,
    label: area.name,
    district: area.administrative_division_level_3_name,
    city: area.administrative_division_level_2_name,
    province: area.administrative_division_level_1_name,
    postalCode: String(area.postal_code).padStart(5, "0"),
  };
}

const UNIT: Record<string, "day" | "hour"> = {
  day: "day",
  days: "day",
  hour: "hour",
  hours: "hour",
};

/**
 * "2 - 3" days → { from: 2, to: 3, unit: "day" }, worded later in the page's language.
 * Without a usable range or unit, Biteship's own text is kept.
 */
export function parseDuration(pricing: BiteshipPricing): ShippingDuration {
  const unit = UNIT[pricing.shipment_duration_unit?.trim().toLowerCase() ?? ""];
  const [from = Number.NaN, to = from] = (pricing.shipment_duration_range ?? "")
    .split("-")
    .map((s) => Number.parseInt(s, 10));
  if (!unit || !Number.isInteger(from) || !Number.isInteger(to)) return { text: pricing.duration };
  return { from, to, unit };
}

/** Normalizes and sorts rates: cheapest first, then courier name. */
export function toShippingRates(pricing: readonly BiteshipPricing[]): ShippingRate[] {
  return pricing
    .filter((p) => Number.isFinite(p.price) && p.price >= 0)
    .map((p) => ({
      courierCode: p.courier_code,
      courierName: p.courier_name,
      serviceCode: p.courier_service_code,
      serviceName: p.courier_service_name,
      description: p.description ?? "",
      duration: parseDuration(p),
      price: Math.round(p.price),
    }))
    .sort((a, b) => a.price - b.price || a.courierName.localeCompare(b.courierName));
}

const STATUS_MAP: Record<string, ShippingStatus> = {
  confirmed: "processing",
  scheduled: "processing",
  allocated: "processing",
  picking_up: "processing",
  courier_not_found: "processing",
  picked: "shipped",
  dropping_off: "shipped",
  on_hold: "shipped",
  delivered: "delivered",
  return_in_transit: "returned",
  returned: "returned",
  cancelled: "cancelled",
  rejected: "cancelled",
  disposed: "cancelled",
};

/** Biteship order status → `shipping_status` enum; null if unknown. */
export function mapBiteshipStatus(status: string): ShippingStatus | null {
  return STATUS_MAP[status.trim().toLowerCase()] ?? null;
}

const RANK: Record<ShippingStatus, number> = {
  pending: 0,
  processing: 1,
  shipped: 2,
  delivered: 3,
  returned: 3,
  cancelled: 3,
};

/**
 * Shipping status only moves forward (webhooks can arrive out of order).
 * delivered/returned/cancelled are final; returned only after processing/shipping.
 */
export function canAdvanceShipping(from: ShippingStatus | null, to: ShippingStatus): boolean {
  if (from === null) return true;
  if (from === to) return false;
  if (RANK[from] >= 3) return false;
  if (to === "returned") return from === "processing" || from === "shipped";
  if (to === "cancelled") return from === "pending" || from === "processing";
  return RANK[to] > RANK[from];
}
