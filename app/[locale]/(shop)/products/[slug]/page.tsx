import type { Metadata } from "next";
import { useLocale, useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Fragment, Suspense } from "react";

import { Container } from "@/components/layout/container";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { formatRating } from "@/components/shared/rating-stars";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductView, productListHref } from "@/features/catalog";
import {
  getProductBySlug,
  getVariantAvailability,
  listProductSlugs,
} from "@/features/catalog/queries";
import type { ProductDetail } from "@/features/catalog";
import { ProductComments } from "@/features/comments";
import { ProductReviews } from "@/features/reviews";
import { RichTextView } from "@/features/rich-text/components/rich-text-view";
import { ClientMessages } from "@/i18n/client-messages";
import { isEmptyDoc } from "@/features/rich-text/document";
import { getPathname, Link } from "@/i18n/navigation";
import { publicEnv } from "@/lib/env/public";
import { productImageUrl } from "@/lib/product-images";

/** Products prerendered at build; others render on first request. */
const PRERENDER_LIMIT = 100;

export async function generateStaticParams() {
  const slugs = await listProductSlugs();
  // Cache Components needs at least one param; the placeholder slug 404s.
  return slugs.length > 0
    ? slugs.slice(0, PRERENDER_LIMIT).map(({ slug }) => ({ slug }))
    : [{ slug: "_" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [t, locale] = await Promise.all([getTranslations("Product"), getLocale()]);
  const product = await getProductBySlug(slug, locale);
  if (!product) return { title: t("notFoundTitle") };

  const description =
    product.description?.slice(0, 160) ?? t("metaFallbackDescription", { name: product.name });
  const image = product.images[0];
  return {
    title: product.name,
    description,
    // Per language: hreflang (proxy Link header, sitemap) must not point across languages.
    alternates: {
      canonical: getPathname({ href: `/products/${product.slug}`, locale }),
    },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      images: image
        ? [{ url: productImageUrl(image.path), alt: image.alt ?? product.name }]
        : undefined,
    },
  };
}

export default function ProductPage({ params }: PageProps<"/[locale]/products/[slug]">) {
  return (
    <Container className="py-8">
      <ClientMessages namespaces={["Product", "Reviews", "Comments"]}>
        {/* Slugs outside generateStaticParams are known only at request time, hence Suspense. */}
        <Suspense fallback={<ProductSkeleton />}>
          {params.then(({ slug }) => (
            <ProductContent slug={slug} />
          ))}
        </Suspense>
      </ClientMessages>
    </Container>
  );
}

async function ProductContent({ slug }: { slug: string }) {
  const product = await getProductBySlug(slug, await getLocale());
  if (!product) notFound();

  // Not awaited: stock streams separately so the cached product info shows first.
  const availabilityPromise = getVariantAvailability(product.variants.map((v) => v.id));

  return (
    <div className="space-y-8">
      <ProductBreadcrumb product={product} />
      <ProductView product={product} availabilityPromise={availabilityPromise} />
      <ProductSections product={product} />
      <ProductJsonLd product={product} />
    </div>
  );
}

/**
 * Description and Reviews start open, Comments closed. Closed panels are not
 * rendered (Base UI), so their data loads on open. The description is always
 * server-rendered for search engines.
 */
function ProductSections({ product }: { product: ProductDetail }) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const { avg, count } = product.rating;
  return (
    <Accordion multiple defaultValue={["description", "reviews"]} className="max-w-3xl border-t">
      <AccordionItem value="description">
        <AccordionTrigger className="py-4 text-base font-semibold">
          {t("description")}
        </AccordionTrigger>
        <AccordionContent keepMounted>
          {product.descriptionDoc && !isEmptyDoc(product.descriptionDoc) ? (
            <RichTextView doc={product.descriptionDoc} />
          ) : product.description ? (
            <p className="whitespace-pre-line text-muted-foreground">{product.description}</p>
          ) : (
            <p className="text-muted-foreground">{t("noDescription")}</p>
          )}
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="reviews" id="ulasan" className="scroll-mt-20">
        <AccordionTrigger className="py-4 text-base font-semibold">
          <span>
            {t("reviews")}
            {count > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ★ {formatRating(avg, locale)} · {count}
              </span>
            )}
          </span>
        </AccordionTrigger>
        {/* Drop AccordionContent's paragraph margins to keep reviews tight. */}
        <AccordionContent className="[&_p:not(:last-child)]:mb-0">
          <ProductReviews productId={product.id} avg={avg} count={count} />
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="comments" id="komentar" className="scroll-mt-20">
        <AccordionTrigger className="py-4 text-base font-semibold">
          {t("comments")}
        </AccordionTrigger>
        <AccordionContent className="[&_p:not(:last-child)]:mb-0">
          <ProductComments productId={product.id} productPath={`/products/${product.slug}`} />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function ProductBreadcrumb({ product }: { product: ProductDetail }) {
  const t = useTranslations("Product");
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/products" />}>
            {t("breadcrumbProducts")}
          </BreadcrumbLink>
        </BreadcrumbItem>
        {product.breadcrumb.map((category) => (
          <Fragment key={category.id}>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={productListHref({ category: category.slug })} />}>
                {category.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </Fragment>
        ))}
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{product.name}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** schema.org/Product structured data for search results. */
function ProductJsonLd({ product }: { product: ProductDetail }) {
  const locale = useLocale();
  const prices = product.variants.map((v) => v.price);
  const url = new URL(
    getPathname({ href: `/products/${product.slug}`, locale }),
    publicEnv.NEXT_PUBLIC_SITE_URL,
  ).toString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    sku: product.variants[0]?.sku,
    image: product.images.map((img) => productImageUrl(img.path)),
    url,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "IDR",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: product.variants.length,
      url,
    },
    // Star rating in Google results; only once there are reviews.
    aggregateRating:
      product.rating.count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.rating.avg,
            reviewCount: product.rating.count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so DB text cannot close the <script> tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
    />
  );
}

function ProductSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <Skeleton className="h-4 w-64" />
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <Skeleton className="aspect-square rounded-lg" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
