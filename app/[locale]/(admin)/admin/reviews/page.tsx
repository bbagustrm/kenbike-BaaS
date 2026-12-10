import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getTranslations } from "next-intl/server";

import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AdminPageHeader, AdminPagination } from "@/features/admin";
import { MasterDetail } from "@/features/admin/components/master-detail";
import {
  AdminReviewDetail,
  AdminReviewSummaries,
} from "@/features/admin/reviews/components/admin-review-list";
import { ImportReviewDialog } from "@/features/admin/reviews/components/import-review-dialog";
import {
  adminReviewsHref,
  parseAdminReviewParams,
  REVIEW_SOURCE_FILTERS,
  REVIEW_STATUS_FILTERS,
} from "@/features/admin/reviews/params";
import { listAdminReviews, listProductChoices } from "@/features/admin/reviews/queries";
import { withSelected } from "@/features/admin/selected-href";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam } from "@/lib/search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.reviews");
  return { title: t("title") };
}

export default async function AdminReviewsPage({
  searchParams,
}: PageProps<"/[locale]/admin/reviews">) {
  const raw = await searchParams;
  const params = parseAdminReviewParams(raw);
  const [admin, { reviews, total, pageCount }, products, t, tAdmin] = await Promise.all([
    requireAdmin(),
    listAdminReviews(params),
    listProductChoices(),
    getTranslations("Admin.reviews"),
    getTranslations("Admin"),
  ]);
  // ?id= picks the review shown on the right; defaults to the first on this page.
  const requestedId = firstParam(raw.id);
  const selected = reviews.find((r) => r.id === requestedId) ?? reviews[0] ?? null;
  const hasFilters = Boolean(
    params.q || params.rating || params.status || params.source || params.productId,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("count", { count: total })}
        actions={<ImportReviewDialog products={products} adminId={admin.id} />}
      />

      <Form action="/admin/reviews" className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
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
          defaultValue={params.status ?? ""}
          aria-label={t("replyStatus")}
        >
          <NativeSelectOption value="">{tAdmin("allStatuses")}</NativeSelectOption>
          {REVIEW_STATUS_FILTERS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`statusFilters.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect name="rating" defaultValue={params.rating ?? ""} aria-label={t("rating")}>
          <NativeSelectOption value="">{t("allRatings")}</NativeSelectOption>
          {[5, 4, 3, 2, 1].map((star) => (
            <NativeSelectOption key={star} value={star}>
              {t("stars", { count: star })}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect name="source" defaultValue={params.source ?? ""} aria-label={t("source")}>
          <NativeSelectOption value="">{t("allSources")}</NativeSelectOption>
          {REVIEW_SOURCE_FILTERS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`sourceFilters.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          name="product"
          defaultValue={params.productId ?? ""}
          aria-label={tAdmin("product")}
          className="max-w-56"
        >
          <NativeSelectOption value="">{tAdmin("allProducts")}</NativeSelectOption>
          {products.map((p) => (
            <NativeSelectOption key={p.id} value={p.id}>
              {p.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit">{tAdmin("apply")}</Button>
        {hasFilters && (
          <Link href="/admin/reviews" className={buttonVariants({ variant: "ghost" })}>
            {tAdmin("reset")}
          </Link>
        )}
      </Form>

      {reviews.length > 0 ? (
        <MasterDetail
          selectedId={requestedId && selected ? selected.id : null}
          list={
            <AdminReviewSummaries
              reviews={reviews}
              selectedId={selected?.id ?? null}
              hrefFor={(id) => withSelected(adminReviewsHref(params), id)}
            />
          }
          detail={selected && <AdminReviewDetail key={selected.id} review={selected} />}
        />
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
        href={(page) => adminReviewsHref({ ...params, page })}
      />
    </div>
  );
}
