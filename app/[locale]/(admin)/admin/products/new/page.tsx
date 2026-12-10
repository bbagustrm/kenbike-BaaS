import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminPageHeader } from "@/features/admin";
import { ProductForm } from "@/features/admin/products/components/product-form";
import { listCategoryOptions } from "@/features/admin/products/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.products");
  return { title: t("add") };
}

export default async function NewProductPage() {
  const [categories, t] = await Promise.all([
    listCategoryOptions(),
    getTranslations("Admin.products"),
  ]);
  return (
    <div className="space-y-6">
      <AdminPageHeader
        backHref="/admin/products"
        backLabel={t("backToList")}
        title={t("add")}
        description={t("newDescription")}
      />
      <ProductForm productId={null} categories={categories} />
    </div>
  );
}
