import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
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

export const metadata: Metadata = {
  title: "Produk",
  description: "Sepeda MTB, road bike, sepeda lipat, sparepart, dan aksesoris.",
};

export default function ProductsPage({ searchParams }: PageProps<"/[locale]/products">) {
  return (
    <Container className="py-10">
      {/* searchParams is request data, so everything reading it sits in Suspense. */}
      <Suspense fallback={<CatalogSkeleton />}>
        {searchParams.then((raw) => (
          <Catalog raw={raw} />
        ))}
      </Suspense>
    </Container>
  );
}

async function Catalog({ raw }: { raw: Record<string, string | string[] | undefined> }) {
  const params = parseProductListParams(raw);
  const [categories, result, ceiling] = await Promise.all([
    listCategories(),
    listProducts(params),
    priceCeiling(),
  ]);
  const category = categories.find((c) => c.slug === params.category);

  const title = params.q ? `Hasil pencarian "${params.q}"` : (category?.name ?? "Semua produk");

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside aria-label="Filter produk" className="lg:sticky lg:top-20 lg:self-start">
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
            <p className="text-sm text-muted-foreground">{result.total} produk</p>
          </div>
          <CatalogSort key={params.sort} params={params} />
        </div>
        {result.items.length > 0 ? (
          <>
            <h2 className="sr-only">Daftar produk</h2>
            <ProductGrid products={result.items} />
            <CatalogPagination params={params} pageCount={result.pageCount} />
          </>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Produk tidak ditemukan</EmptyTitle>
              <EmptyDescription>
                Coba kata kunci lain atau longgarkan filter harga.
              </EmptyDescription>
            </EmptyHeader>
            <Link href="/products" className={buttonVariants({ variant: "outline" })}>
              Lihat semua produk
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
