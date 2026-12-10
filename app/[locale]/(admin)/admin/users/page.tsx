import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AdminPageHeader, AdminPagination } from "@/features/admin";
import { UserTable } from "@/features/admin/users/components/user-table";
import { listAdminUsers, parseAdminUserParams } from "@/features/admin/users/queries";
import { requireAdmin } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.users");
  return { title: t("title") };
}

export default async function AdminUsersPage({ searchParams }: PageProps<"/[locale]/admin/users">) {
  const params = parseAdminUserParams(await searchParams);
  const [me, { users, total, pageCount }, t, tAdmin] = await Promise.all([
    requireAdmin(),
    listAdminUsers(params),
    getTranslations("Admin.users"),
    getTranslations("Admin"),
  ]);

  const href = (page: number) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.role) sp.set("role", params.role);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/admin/users?${qs}` : "/admin/users";
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t("title")} description={t("count", { count: total })} />

      <Form action="/admin/users" className="flex flex-wrap items-center gap-2">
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
        <NativeSelect name="role" defaultValue={params.role ?? ""} aria-label={t("role")}>
          <NativeSelectOption value="">{t("allRoles")}</NativeSelectOption>
          <NativeSelectOption value="admin">{t("roles.admin")}</NativeSelectOption>
          <NativeSelectOption value="customer">{t("roles.customer")}</NativeSelectOption>
        </NativeSelect>
        <Button type="submit">{tAdmin("apply")}</Button>
      </Form>

      {users.length > 0 ? (
        <UserTable users={users} currentUserId={me.id} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <AdminPagination page={params.page} pageCount={pageCount} href={href} />
    </div>
  );
}
