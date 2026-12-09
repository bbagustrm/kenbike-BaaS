import "server-only";

import { getTranslations } from "next-intl/server";

import { listCategories } from "@/features/catalog/queries";

export type NavLink = { href: string; label: string };

/**
 * "All products" followed by the categories the admin marked "Tampilkan di navbar",
 * in sort order. Cached with the category list (tag "categories"). Category names have
 * one language only.
 */
export async function getNavLinks(): Promise<NavLink[]> {
  const [categories, t] = await Promise.all([listCategories(), getTranslations("Navigation")]);
  return [
    { href: "/products", label: t("allProducts") },
    ...categories
      .filter((c) => c.showInNav)
      .map((c) => ({ href: `/products?category=${encodeURIComponent(c.slug)}`, label: c.name })),
  ];
}
