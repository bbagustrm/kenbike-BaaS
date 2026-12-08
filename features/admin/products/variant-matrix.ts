import type { OptionFormValues, VariantFormValues } from "./schemas";

type Defaults = Pick<VariantFormValues, "price" | "stock">;

/** All option value combinations; one empty combination when there are no options. */
export function combinations(options: OptionFormValues[]): Record<string, string>[] {
  return options.reduce<Record<string, string>[]>(
    (acc, option) =>
      acc.flatMap((combo) => option.values.map((value) => ({ ...combo, [option.name]: value }))),
    [{}],
  );
}

/** Row key from values (not option names), so renaming an option keeps the data. */
export function comboKey(options: OptionFormValues[], combo: Record<string, string>): string {
  return options.map((o) => (combo[o.name] ?? "").toLowerCase()).join("|");
}

/** Variant label, e.g. "Merah / M". */
export function comboLabel(options: OptionFormValues[], combo: Record<string, string>): string {
  return (
    options
      .map((o) => combo[o.name])
      .filter(Boolean)
      .join(" / ") || "Default"
  );
}

function skuPart(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase()
      .slice(0, 6) || "X"
  );
}

export function suggestSku(
  base: string,
  options: OptionFormValues[],
  combo: Record<string, string>,
) {
  const parts = options
    .map((o) => combo[o.name])
    .filter((v): v is string => Boolean(v))
    .map(skuPart);
  return [base, ...parts].join("-").slice(0, 50);
}

/**
 * Rebuilds variant rows after options change. Rows with the same value combination
 * keep their id, SKU, price, and stock; new rows take the first existing row's price
 * (or `defaults`), stock from `defaults`, and a suggested SKU. Options missing a name
 * or values are ignored until complete.
 */
export function buildVariantRows(
  rawOptions: OptionFormValues[],
  current: VariantFormValues[],
  skuBase: string,
  defaults: Defaults,
): VariantFormValues[] {
  const options = rawOptions.filter((o) => o.name.trim() && o.values.length > 0);
  const previousOptions = rawOptionsOf(current);
  const byKey = new Map(current.map((row) => [comboKey(previousOptions, row.options), row]));
  const template = current[0] ?? null;
  const used = new Set<VariantFormValues>();
  // First option on an option-less product: reuse the "Default" variant once.
  let defaultRow = previousOptions.length === 0 && current.length === 1 ? current[0] : undefined;

  return combinations(options).map((combo) => {
    let existing = byKey.get(comboKey(options, combo));
    if (existing && used.has(existing)) existing = undefined;
    if (!existing && defaultRow) {
      existing = defaultRow;
      defaultRow = undefined;
    }

    if (existing) {
      used.add(existing);
      return { ...existing, options: combo };
    }
    return {
      options: combo,
      sku: suggestSku(skuBase, options, combo),
      price: template?.price ?? defaults.price,
      stock: defaults.stock,
      isActive: true,
    };
  });
}

/** Option order of existing rows, rebuilt from the row's `options` keys. */
function rawOptionsOf(rows: VariantFormValues[]): OptionFormValues[] {
  const names = rows[0] ? Object.keys(rows[0].options) : [];
  return names.map((name) => ({ name, values: [] }));
}

/** SKU base from the slug's word initials, e.g. "polygon-xtrada-5" → "KB-PX5". */
export function skuBaseFromSlug(slug: string): string {
  const initials = slug
    .split("-")
    .filter(Boolean)
    .map((word) => word[0]!.toUpperCase())
    .join("")
    .slice(0, 10);
  return initials ? `KB-${initials}` : "KB";
}
