"use client";

import { useTranslations } from "next-intl";

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useRouter } from "@/i18n/navigation";

import {
  type ProductListParams,
  type ProductSort,
  SORT_OPTIONS,
  productListHref,
} from "../search-params";

/** Sort dropdown above the results; keeps the filters and goes back to page 1. */
export function CatalogSort({ params }: { params: ProductListParams }) {
  const router = useRouter();
  const t = useTranslations("Catalog");

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{t("sortLabel")}</span>
      <NativeSelect
        aria-label={t("sortAria")}
        defaultValue={params.sort}
        onChange={(e) =>
          router.push(
            productListHref({ ...params, sort: e.currentTarget.value as ProductSort, page: 1 }),
          )
        }
      >
        {SORT_OPTIONS.map((value) => (
          <NativeSelectOption key={value} value={value}>
            {t(`sort.${value}`)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}
