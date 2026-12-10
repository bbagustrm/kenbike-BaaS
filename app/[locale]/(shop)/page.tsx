import { ArrowRightIcon, BikeIcon, PackageIcon, WrenchIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";
import { ProductGrid, productListHref } from "@/features/catalog";
import { listCategories, listProducts } from "@/features/catalog/queries";
import { Link } from "@/i18n/navigation";

const CATEGORY_ICONS: Record<string, typeof BikeIcon> = {
  sepeda: BikeIcon,
  sparepart: WrenchIcon,
  aksesoris: PackageIcon,
};

// All data here comes from "use cache" queries, so the home page is part of the
// static shell; only the navbar user slot streams per request.
export default async function HomePage() {
  const [t, locale] = await Promise.all([getTranslations("Home"), getLocale()]);
  const [categories, newest] = await Promise.all([
    listCategories(),
    listProducts({ sort: "newest", page: 1 }, locale),
  ]);
  const roots = categories.filter((c) => !c.parentId);

  return (
    <>
      <section className="border-b bg-muted/30">
        <Container className="flex flex-col items-start gap-6 py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">{t("heroSubtitle")}</p>
          <Link href="/products" className={buttonVariants({ size: "lg" })}>
            {t("heroCta")}
            <ArrowRightIcon />
          </Link>
        </Container>
      </section>

      <Container className="space-y-6 py-12">
        <h2 className="text-xl font-semibold tracking-tight">{t("shopByCategory")}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {roots.map((category) => {
            const Icon = CATEGORY_ICONS[category.slug] ?? PackageIcon;
            const children = categories.filter((c) => c.parentId === category.id);
            return (
              <Link
                key={category.id}
                href={productListHref({ category: category.slug })}
                className="group flex items-center gap-4 rounded-xl border p-5 transition-colors hover:bg-muted/50"
              >
                <Icon className="size-8 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-medium group-hover:underline">{category.name}</p>
                  {children.length > 0 && (
                    <p className="truncate text-sm text-muted-foreground">
                      {children.map((c) => c.name).join(" · ")}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </Container>

      <Container className="space-y-6 pb-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight">{t("newest")}</h2>
          <Link href="/products" className={buttonVariants({ variant: "link", className: "px-0" })}>
            {t("viewAll")}
          </Link>
        </div>
        <ProductGrid products={newest.items.slice(0, 8)} />
      </Container>
    </>
  );
}
