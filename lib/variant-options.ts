/**
 * PostgREST embed shape of a variant's option values:
 * `product_variant_options (value:product_option_values (value, sort_order, option:product_options (sort_order)))`.
 */
export type VariantOptionRow = {
  value: { value: string; sort_order: number; option: { sort_order: number } | null } | null;
};

/** A variant's option values in the product's option order (Color, then Size, ...). */
export function sortedOptionValues(rows: readonly VariantOptionRow[]) {
  return rows
    .flatMap((row) => (row.value ? [row.value] : []))
    .sort((a, b) => (a.option?.sort_order ?? 0) - (b.option?.sort_order ?? 0));
}

/** Variant label, e.g. "Merah / M"; `fallback` for products without options. */
export function variantLabelFromRows(rows: readonly VariantOptionRow[], fallback = ""): string {
  return (
    sortedOptionValues(rows)
      .map((v) => v.value)
      .join(" / ") || fallback
  );
}

/** Comparator ordering variants by their option value order. */
export function compareOptionRank(
  a: readonly VariantOptionRow[],
  b: readonly VariantOptionRow[],
): number {
  const ra = sortedOptionValues(a);
  const rb = sortedOptionValues(b);
  return ra.reduce((acc, v, i) => acc || v.sort_order - (rb[i]?.sort_order ?? 0), 0);
}
