import type { VariantFormValues } from "./schemas";

/** Option rows from the DB (embed `product_options (… values:product_option_values (…))`). */
export type DbOption = {
  name: string;
  sort_order: number;
  values: { id: string; value: string; sort_order: number }[];
};

/** Variant rows from the DB with their option value ids. */
export type DbVariant = {
  id: string;
  sku: string;
  price: number;
  is_active: boolean;
  created_at: string;
  option_values: { option_value_id: string }[];
};

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

/** Options and values in the admin-defined order. */
export function sortOptions(options: readonly DbOption[]) {
  return [...options]
    .sort(bySort)
    .map((o) => ({ name: o.name, values: [...o.values].sort(bySort) }));
}

type SortedOption = ReturnType<typeof sortOptions>[number];

/** A variant's option combination, e.g. { Warna: "Merah", Ukuran: "M" }. */
export function comboOf(options: readonly SortedOption[], valueIds: readonly string[]) {
  const combo: Record<string, string> = {};
  for (const option of options) {
    const value = option.values.find((v) => valueIds.includes(v.id));
    if (value) combo[option.name] = value.value;
  }
  return combo;
}

/** Variant label, e.g. "Merah / M"; "Default" for products without options. */
export function labelOf(options: readonly SortedOption[], valueIds: readonly string[]) {
  const combo = comboOf(options, valueIds);
  return (
    options
      .map((o) => combo[o.name])
      .filter(Boolean)
      .join(" / ") || "Default"
  );
}

/**
 * Variant matrix rows for the form: one per combination (active variants win on
 * duplicates), skipping variants with incomplete option mappings, ordered by option
 * value order. `quantityOf` supplies current physical stock (also `stockOriginal`).
 */
export function toFormVariants(
  options: readonly SortedOption[],
  variants: readonly DbVariant[],
  quantityOf: (variantId: string) => number,
): VariantFormValues[] {
  const seen = new Set<string>();
  const rows = [...variants]
    .sort(
      (a, b) =>
        Number(b.is_active) - Number(a.is_active) || a.created_at.localeCompare(b.created_at),
    )
    .flatMap((v) => {
      const combo = comboOf(
        options,
        v.option_values.map((ov) => ov.option_value_id),
      );
      const key = options.map((o) => combo[o.name] ?? "").join("|");
      if (Object.keys(combo).length !== options.length || seen.has(key)) return [];
      seen.add(key);
      const quantity = quantityOf(v.id);
      return [
        {
          id: v.id,
          options: combo,
          sku: v.sku,
          price: v.price,
          stock: quantity,
          stockOriginal: quantity,
          isActive: v.is_active,
        },
      ];
    });

  const rank = (combo: Record<string, string>) =>
    options.map((o) => o.values.findIndex((v) => v.value === combo[o.name]));
  return rows.sort((a, b) => {
    const rb = rank(b.options);
    return rank(a.options).reduce((acc, x, i) => acc || x - (rb[i] ?? 0), 0);
  });
}
