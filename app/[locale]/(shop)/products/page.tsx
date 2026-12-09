import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { ClientMessages } from "@/i18n/client-messages";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CatalogFilters,
  CatalogPagination,
  CatalogSort,
  ProductGrid,
  ProductGridSkeleton,
  parseProductListParams,
} from "@/features/catalog";
import { listCategories, listProducts, priceCeiling } from "@/features/catalog/queries";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Catalog");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default function ProductsPage({ searchParams }: PageProps<"/[locale]/products">) {
  return (
    <Container className="py-10">
      <ClientMessages namespaces={["Catalog"]}>
        {/* searchParams is request data, so everything reading it sits in Suspense. */}
        <Suspense fallback={<CatalogSkeleton />}>
          {searchParams.then((raw) => (
            <Catalog raw={raw} />
          ))}
        </Suspense>
      </ClientMessages>
    </Container>
  );
}

async function Catalog({ raw }: { raw: Record<string, string | string[] | undefined> }) {
  const params = parseProductListParams(raw);
  const [t, locale] = await Promise.all([getTranslations("Catalog"), getLocale()]);
  const [categories, result, ceiling] = await Promise.all([
    listCategories(),
    listProducts(params, locale),
    priceCeiling(),
  ]);
  const category = categories.find((c) => c.slug === params.category);

  const title = params.q
    ? t("searchTitle", { query: params.q })
    : (category?.name ?? t("allProducts"));

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside aria-label={t("filtersLabel")} className="lg:sticky lg:top-20 lg:self-start">
        {/* key: reset form values when the URL changes via other navigation (e.g. the menu). */}
        <CatalogFilters
          key={JSON.stringify(params)}
          params={params}
          categories={categories}
          priceCeiling={ceiling}
        />
      </aside>
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            <p className="text-sm text-muted-foreground">
              {t("productCount", { count: result.total })}
            </p>
          </div>
          <CatalogSort key={params.sort} params={params} />
        </div>
        {result.items.length > 0 ? (
          <>
            <h2 className="sr-only">{t("listHeading")}</h2>
            <ProductGrid products={result.items} />
            <CatalogPagination params={params} pageCount={result.pageCount} />
          </>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
              <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
            </EmptyHeader>
            <Link href="/products" className={buttonVariants({ variant: "outline" })}>
              {t("viewAll")}
            </Link>
          </Empty>
        )}
      </div>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <Skeleton className="h-72" />
      <div className="space-y-6">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-8 w-40" />
        </div>
        <ProductGridSkeleton />
      </div>
    </div>
  );
}
