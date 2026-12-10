import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminPageHeader } from "@/features/admin";
import {
  AddCategoryButton,
  CategoryTable,
} from "@/features/admin/categories/components/category-table";
import { asTree, listAdminCategories } from "@/features/admin/categories/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.categories");
  return { title: t("title") };
}

export default async function AdminCategoriesPage() {
  const [categories, t] = await Promise.all([
    listAdminCategories(),
    getTranslations("Admin.categories"),
  ]);
  const parents = categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={t("count", { count: categories.length })}
        actions={<AddCategoryButton parents={parents} />}
      />
      <CategoryTable rows={asTree(categories)} />
    </div>
  );
}
