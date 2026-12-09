import { Price } from "@/components/shared/price";
import { formatRating } from "@/components/shared/rating-stars";
import { Badge } from "@/components/ui/badge";
import { StarIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { ProductCardData } from "../types";
import { ProductImage } from "@/components/shared/product-image";
import { Link } from "@/i18n/navigation";

export function ProductCard({
  product,
  priority,
}: {
  product: ProductCardData;
  priority?: boolean;
}) {
  const t = useTranslations("Catalog");
  const locale = useLocale();
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative">
        <ProductImage
          path={product.imagePath}
          alt={product.name}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          priority={priority}
          className="transition-opacity group-hover:opacity-90"
        />
        {product.preorderDays !== null && (
          <Badge className="absolute top-2 left-2 bg-amber-500 text-white dark:bg-amber-500">
            {t("preorder")}
          </Badge>
        )}
      </div>
      <div className="space-y-1">
        {product.categoryName && (
          <p className="text-xs text-muted-foreground">{product.categoryName}</p>
        )}
        <h3 className="line-clamp-2 text-sm font-medium group-hover:underline">{product.name}</h3>
        <p className="text-sm">
          {product.priceMin !== product.priceMax && (
            <span className="text-muted-foreground">{t("priceFrom")} </span>
          )}
          <Price min={product.priceMin} />
        </p>
        {product.rating.count > 0 && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <StarIcon className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-medium text-foreground">
              {formatRating(product.rating.avg, locale)}
            </span>
            <span>({product.rating.count})</span>
            <span className="sr-only">{t("reviews")}</span>
          </p>
        )}
      </div>
    </Link>
  );
}
