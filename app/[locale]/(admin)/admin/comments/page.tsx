import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";

import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AdminPageHeader } from "@/features/admin";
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
import { Link } from "@/i18n/navigation";
import { firstParam } from "@/lib/search";

export const metadata: Metadata = { title: "Komentar · Admin" };

export default async function AdminCommentsPage({
  searchParams,
}: PageProps<"/[locale]/admin/comments">) {
  const raw = await searchParams;
  const params = parseAdminCommentParams(raw);
  const [{ comments, total, pageCount }, products] = await Promise.all([
    listAdminComments(params),
    listProductChoices(),
  ]);

  // ?id= picks the question shown on the right; defaults to the first on this page.
  const requestedId = firstParam(raw.id);
  const selected = comments.find((c) => c.id === requestedId) ?? comments[0] ?? null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Komentar"
        description={`${total} ${COMMENT_FILTERS[params.filter].toLowerCase()} · tanya-jawab di halaman produk`}
      />

      <Form action="/admin/comments" className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            placeholder="Isi komentar, nama, atau produk…"
            aria-label="Cari komentar"
            defaultValue={params.q}
            className="pl-8"
          />
        </div>
        <NativeSelect name="status" defaultValue={params.filter} aria-label="Status">
          {Object.entries(COMMENT_FILTERS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          name="product"
          defaultValue={params.productId ?? ""}
          aria-label="Produk"
          className="max-w-56"
        >
          <NativeSelectOption value="">Semua produk</NativeSelectOption>
          {products.map((p) => (
            <NativeSelectOption key={p.id} value={p.id}>
              {p.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit">Terapkan</Button>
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
              {params.filter === "unanswered"
                ? "Semua pertanyaan sudah dijawab 🎉"
                : "Tidak ada komentar"}
            </EmptyTitle>
            <EmptyDescription>
              {params.q || params.productId
                ? "Ubah filter pencarian."
                : "Pertanyaan pembeli di halaman produk akan muncul di sini."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {pageCount > 1 && (
        <nav aria-label="Halaman" className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Halaman {params.page} dari {pageCount}
          </span>
          <div className="flex gap-2">
            {params.page > 1 && (
              <Link
                href={adminCommentsHref({ ...params, page: params.page - 1 })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Sebelumnya
              </Link>
            )}
            {params.page < pageCount && (
              <Link
                href={adminCommentsHref({ ...params, page: params.page + 1 })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Berikutnya
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
