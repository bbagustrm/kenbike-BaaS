import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getTranslations } from "next-intl/server";

import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AdminPageHeader, AdminPagination } from "@/features/admin";
import { AdminOrderTable } from "@/features/admin/orders/components/admin-order-table";
import {
  ADMIN_ORDER_FILTERS,
  adminOrdersHref,
  parseAdminOrderParams,
} from "@/features/admin/orders/filters";
import { listAdminOrders } from "@/features/admin/orders/queries";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.orders");
  return { title: t("title") };
}

export default async function AdminOrdersPage({
  searchParams,
}: PageProps<"/[locale]/admin/orders">) {
  const params = parseAdminOrderParams(await searchParams);
  const [{ rows, total, pageCount }, t, tAdmin, tStatus] = await Promise.all([
    listAdminOrders(params),
    getTranslations("Admin.orders"),
    getTranslations("Admin"),
    getTranslations("OrderStatus.filter"),
  ]);
  const hasFilters = Boolean(params.filter || params.q || params.from || params.to);

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t("title")} description={t("count", { count: total })} />

      <Form action="/admin/orders" className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-56 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchLabel")}
            defaultValue={params.q}
            className="pl-8"
          />
        </div>
        <NativeSelect
          name="status"
          defaultValue={params.filter ?? ""}
          aria-label={tAdmin("status")}
        >
          <NativeSelectOption value="">{tAdmin("allStatuses")}</NativeSelectOption>
          {ADMIN_ORDER_FILTERS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {tStatus(value)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t("from")}
          <Input type="date" name="from" defaultValue={params.from} className="w-40" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {t("to")}
          <Input type="date" name="to" defaultValue={params.to} className="w-40" />
        </label>
        <Button type="submit">{tAdmin("apply")}</Button>
        {hasFilters && (
          <Link href="/admin/orders" className={buttonVariants({ variant: "ghost" })}>
            {tAdmin("reset")}
          </Link>
        )}
      </Form>

      {rows.length > 0 ? (
        <AdminOrderTable rows={rows} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>
              {hasFilters ? tAdmin("emptyFiltered") : t("emptyDescription")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <AdminPagination
        page={params.page}
        pageCount={pageCount}
        href={(page) => adminOrdersHref({ ...params, page })}
      />
    </div>
  );
}
