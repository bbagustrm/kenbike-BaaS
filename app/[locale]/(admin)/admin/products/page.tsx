import { PlusIcon, SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getTranslations } from "next-intl/server";

import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AdminPageHeader, AdminPagination } from "@/features/admin";
import { ProductTable } from "@/features/admin/products/components/product-table";
import {
  type AdminProductListParams,
  listAdminProducts,
  listCategoryOptions,
} from "@/features/admin/products/queries";
import { Link } from "@/i18n/navigation";
import { firstParam } from "@/lib/search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.products");
  return { title: t("title") };
}

export default async function AdminProductsPage({
  searchParams,
}: PageProps<"/[locale]/admin/products">) {
  const raw = await searchParams;
  const status = firstParam(raw.status);
  const params: AdminProductListParams = {
    q: firstParam(raw.q)?.trim().slice(0, 100) || undefined,
    category: firstParam(raw.category) || undefined,
    status: status === "active" || status === "inactive" ? status : undefined,
    page: Math.max(1, Math.min(500, Number.parseInt(firstParam(raw.page) ?? "1", 10) || 1)),
  };

  const [{ rows, total, pageCount }, categories, t, tAdmin] = await Promise.all([
    listAdminProducts(params),
    listCategoryOptions(),
    getTranslations("Admin.products"),
    getTranslations("Admin"),
  ]);

  const pageHref = (page: number) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.category) sp.set("category", params.category);
    if (params.status) sp.set("status", params.status);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("count", { count: total })}
        actions={
          <Link href="/admin/products/new" className={buttonVariants()}>
            <PlusIcon />
            {t("add")}
          </Link>
        }
      />

      <Form action="/admin/products" className="flex flex-wrap items-center gap-2">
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
          name="category"
          defaultValue={params.category ?? ""}
          aria-label={t("category")}
        >
          <NativeSelectOption value="">{t("allCategories")}</NativeSelectOption>
          {categories.map((c) => (
            <NativeSelectOption key={c.id} value={c.id}>
              {c.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect name="status" defaultValue={params.status ?? ""} aria-label={t("status")}>
          <NativeSelectOption value="">{t("allStatuses")}</NativeSelectOption>
          <NativeSelectOption value="active">{tAdmin("active")}</NativeSelectOption>
          <NativeSelectOption value="inactive">{tAdmin("inactive")}</NativeSelectOption>
        </NativeSelect>
        <Button type="submit" variant="outline">
          {tAdmin("filter")}
        </Button>
      </Form>

      {rows.length > 0 ? (
        <ProductTable rows={rows} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <AdminPagination page={params.page} pageCount={pageCount} href={pageHref} />
    </div>
  );
}
