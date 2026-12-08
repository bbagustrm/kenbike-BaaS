import type { RateItem } from "@/lib/biteship/types";

/** Cart line with the variant's parcel data (per-unit weight and dimensions). */
export type ShippableLine = {
  name: string;
  price: number;
  quantity: number;
  weightGram: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
};

/** Items for the Biteship Rates API (per-unit weight in grams, dimensions in cm). */
export function toRateItems(lines: readonly ShippableLine[]): RateItem[] {
  return lines
    .filter((l) => l.quantity > 0)
    .map((l) => ({
      name: l.name.slice(0, 100),
      value: Math.max(0, Math.round(l.price)),
      quantity: l.quantity,
      weight: Math.max(1, Math.round(l.weightGram)),
      length: Math.max(1, Math.round(l.lengthCm)),
      width: Math.max(1, Math.round(l.widthCm)),
      height: Math.max(1, Math.round(l.heightCm)),
    }));
}
