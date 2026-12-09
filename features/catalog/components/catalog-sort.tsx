"use client";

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

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Urutkan</span>
      <NativeSelect
        aria-label="Urutkan produk"
        defaultValue={params.sort}
        onChange={(e) =>
          router.push(
            productListHref({ ...params, sort: e.currentTarget.value as ProductSort, page: 1 }),
          )
        }
      >
        {Object.entries(SORT_OPTIONS).map(([value, label]) => (
          <NativeSelectOption key={value} value={value}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}
