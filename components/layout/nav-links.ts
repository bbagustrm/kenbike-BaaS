import "server-only";

import { listCategories } from "@/features/catalog/queries";

export type NavLink = { href: string; label: string };

const ALL_PRODUCTS: NavLink = { href: "/products", label: "Semua Produk" };

/**
 * "Semua Produk" followed by the categories the admin marked "Tampilkan di navbar",
 * in sort order. Cached with the category list (tag "categories").
 */
export async function getNavLinks(): Promise<NavLink[]> {
  const categories = await listCategories();
  return [
    ALL_PRODUCTS,
    ...categories
      .filter((c) => c.showInNav)
      .map((c) => ({ href: `/products?category=${encodeURIComponent(c.slug)}`, label: c.name })),
  ];
}
