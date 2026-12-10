import { PackageIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  OrderFilters,
  OrderList,
  type OrderFilter,
  ordersHref,
  parseOrderFilter,
} from "@/features/orders";
import { listMyOrders } from "@/features/orders/queries";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";
import { firstParam } from "@/lib/search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Orders");
  return { title: t("metaTitle") };
}

export default function OrdersPage({ searchParams }: PageProps<"/[locale]/account/orders">) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      {searchParams.then((sp) => (
        <Orders
          filter={parseOrderFilter(firstParam(sp.status))}
          page={Math.max(1, Math.min(500, Number.parseInt(firstParam(sp.page) ?? "1", 10) || 1))}
        />
      ))}
    </Suspense>
  );
}

async function Orders({ filter, page }: { filter?: OrderFilter; page: number }) {
  await requireUser("/account/orders");
  const [{ orders, total, pageCount }, t] = await Promise.all([
    listMyOrders({ filter, page }),
    getTranslations("Orders"),
  ]);

  return (
    <div className="space-y-4">
      <OrderFilters active={filter} />
      {orders.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PackageIcon />
            </EmptyMedia>
            <EmptyTitle>{filter ? t("emptyFilteredTitle") : t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>
              {filter ? t("emptyFilteredDescription") : t("emptyDescription")}
            </EmptyDescription>
          </EmptyHeader>
          {!filter && (
            <Link href="/products" className={buttonVariants()}>
              {t("startShopping")}
            </Link>
          )}
        </Empty>
      ) : (
        <OrderList orders={orders} />
      )}
      {pageCount > 1 && (
        <nav aria-label={t("pagination")} className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {t("pageInfo", { total, page, pages: pageCount })}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={ordersHref(filter, page - 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {t("previous")}
              </Link>
            )}
            {page < pageCount && (
              <Link
                href={ordersHref(filter, page + 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {t("next")}
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <Skeleton className="h-8 w-80" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}
