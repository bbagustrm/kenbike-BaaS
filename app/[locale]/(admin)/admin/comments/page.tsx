import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AdminPageHeader, AdminPagination } from "@/features/admin";
import {
  AdminCommentDetail,
  AdminCommentSummaries,
} from "@/features/admin/comments/components/admin-comment-list";
import {
  adminCommentsHref,
  COMMENT_FILTERS,
  parseAdminCommentParams,
} from "@/features/admin/comments/params";
import { listAdminComments } from "@/features/admin/comments/queries";
import { MasterDetail } from "@/features/admin/components/master-detail";
import { listProductChoices } from "@/features/admin/reviews/queries";
import { withSelected } from "@/features/admin/selected-href";
import { firstParam } from "@/lib/search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.comments");
  return { title: t("title") };
}

export default async function AdminCommentsPage({
  searchParams,
}: PageProps<"/[locale]/admin/comments">) {
  const raw = await searchParams;
  const params = parseAdminCommentParams(raw);
  const [{ comments, total, pageCount }, products, t, tAdmin] = await Promise.all([
    listAdminComments(params),
    listProductChoices(),
    getTranslations("Admin.comments"),
    getTranslations("Admin"),
  ]);

  // ?id= picks the question shown on the right; defaults to the first on this page.
  const requestedId = firstParam(raw.id);
  const selected = comments.find((c) => c.id === requestedId) ?? comments[0] ?? null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t(`counts.${params.filter}`, { count: total })}
      />

      <Form action="/admin/comments" className="flex flex-wrap items-center gap-2">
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
        <NativeSelect name="status" defaultValue={params.filter} aria-label={tAdmin("status")}>
          {COMMENT_FILTERS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`filters.${value}`)}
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
      </Form>

      {comments.length > 0 ? (
        <MasterDetail
          selectedId={requestedId && selected ? selected.id : null}
          list={
            <AdminCommentSummaries
              comments={comments}
              selectedId={selected?.id ?? null}
              hrefFor={(id) => withSelected(adminCommentsHref(params), id)}
            />
          }
          detail={selected && <AdminCommentDetail key={selected.id} comment={selected} />}
        />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {params.filter === "unanswered" ? t("emptyAllAnswered") : t("emptyTitle")}
            </EmptyTitle>
            <EmptyDescription>
              {params.q || params.productId ? tAdmin("emptyFiltered") : t("emptyDescription")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <AdminPagination
        page={params.page}
        pageCount={pageCount}
        href={(page) => adminCommentsHref({ ...params, page })}
      />
    </div>
  );
}
