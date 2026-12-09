"use client";

import { SlidersHorizontalIcon, XIcon } from "lucide-react";
import Form from "next/form";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { getPathname, Link } from "@/i18n/navigation";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

import { PRICE_STEP, type ProductListParams, productListHref } from "../search-params";
import type { Category } from "../types";

const snapDown = (v: number) => Math.floor(v / PRICE_STEP) * PRICE_STEP;
const snapUp = (v: number) => Math.ceil(v / PRICE_STEP) * PRICE_STEP;

/**
 * Filter sidebar as a GET form (next/form: client-side navigation that also works
 * without JS); state lives in the URL, so it can be shared. The sort is kept as a
 * hidden field and changed separately by CatalogSort.
 */
export function CatalogFilters({
  params,
  categories,
  priceCeiling,
}: {
  params: ProductListParams;
  categories: Category[];
  /** Slider maximum (highest product price, rounded up to PRICE_STEP). */
  priceCeiling: number;
}) {
  const t = useTranslations("Catalog");
  const locale = useLocale();
  const roots = categories.filter((c) => !c.parentId);
  const [range, setRange] = useState<[number, number]>([
    Math.min(snapDown(params.min ?? 0), priceCeiling),
    Math.min(snapUp(params.max ?? priceCeiling), priceCeiling),
  ]);
  const [low, high] = range;
  const hasFilters =
    Boolean(params.category) || params.min !== undefined || params.max !== undefined;

  return (
    <Form action={getPathname({ href: "/products", locale })} className="space-y-6">
      {params.q && <input type="hidden" name="q" value={params.q} />}
      {params.sort !== "newest" && <input type="hidden" name="sort" value={params.sort} />}
      {/* The bounds mean "no limit", so they are left out of the URL. */}
      {low > 0 && <input type="hidden" name="min" value={low} />}
      {high < priceCeiling && <input type="hidden" name="max" value={high} />}

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">{t("category")}</legend>
        <CategoryRadio value="" label={t("allCategories")} current={params.category} />
        {roots.map((root) => (
          <div key={root.id} className="space-y-1">
            <CategoryRadio value={root.slug} label={root.name} current={params.category} />
            {categories
              .filter((c) => c.parentId === root.id)
              .map((child) => (
                <CategoryRadio
                  key={child.id}
                  value={child.slug}
                  label={child.name}
                  current={params.category}
                  nested
                />
              ))}
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">{t("price")}</legend>
        <Slider
          min={0}
          max={priceCeiling}
          step={PRICE_STEP}
          minStepsBetweenValues={1}
          value={range}
          onValueChange={(value) => {
            if (Array.isArray(value)) setRange([value[0] ?? 0, value[1] ?? priceCeiling]);
          }}
          aria-label={t("priceRange")}
        />
        <p className="flex justify-between text-sm tabular-nums" aria-live="polite">
          <span>{formatRupiah(low)}</span>
          <span>
            {formatRupiah(high)}
            {high >= priceCeiling && "+"}
          </span>
        </p>
      </fieldset>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          <SlidersHorizontalIcon />
          {t("apply")}
        </Button>
        {hasFilters && (
          <Link
            href={productListHref({ q: params.q, sort: params.sort })}
            className={buttonVariants({ variant: "ghost" })}
            aria-label={t("clearFilters")}
          >
            <XIcon />
            {t("reset")}
          </Link>
        )}
      </div>
    </Form>
  );
}

function CategoryRadio({
  value,
  label,
  current,
  nested,
}: {
  value: string;
  label: string;
  current: string | undefined;
  nested?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2 text-sm text-muted-foreground has-checked:font-medium has-checked:text-foreground",
        nested && "pl-6",
      )}
    >
      <input
        type="radio"
        name="category"
        value={value}
        defaultChecked={(current ?? "") === value}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  );
}
