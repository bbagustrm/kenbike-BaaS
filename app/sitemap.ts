import type { MetadataRoute } from "next";

import { listCategories, listProductSlugs } from "@/features/catalog/queries";
import { routing } from "@/i18n/routing";
import { publicEnv } from "@/lib/env/public";

type Page = Omit<MetadataRoute.Sitemap[number], "url" | "alternates"> & { path: string };

/** Each page once per language, every entry listing all of them (hreflang). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([listProductSlugs(), listCategories()]);

  const pages: Page[] = [
    { path: "/", changeFrequency: "daily", priority: 1 },
    { path: "/products", changeFrequency: "daily", priority: 0.9 },
    ...categories.map((c) => ({
      path: `/products?category=${encodeURIComponent(c.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      path: `/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];

  return pages.flatMap(({ path, ...entry }) => {
    const languages = Object.fromEntries(
      routing.locales.map((locale) => [locale, localizedUrl(path, locale)]),
    );
    return routing.locales.map((locale) => ({
      ...entry,
      url: localizedUrl(path, locale),
      alternates: {
        languages: { ...languages, "x-default": localizedUrl(path, routing.defaultLocale) },
      },
    }));
  });
}

function localizedUrl(path: string, locale: string): string {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  // "/en" rather than "/en/" for the home page; "/en?x" for query-only paths.
  const rest = path === "/" ? "" : path;
  return `${publicEnv.NEXT_PUBLIC_SITE_URL}${prefix}${rest || (prefix ? "" : "/")}`;
}
