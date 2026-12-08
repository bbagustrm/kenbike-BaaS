import { BikeIcon } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/utils";

import { productImageUrl } from "@/lib/product-images";

type ProductImageProps = {
  path: string | null;
  alt: string;
  sizes: string;
  /** Above-the-fold (LCP) image: load eagerly with high priority. */
  priority?: boolean;
  className?: string;
};

/** Square product image, with an icon placeholder when there is no photo. */
export function ProductImage({ path, alt, sizes, priority, className }: ProductImageProps) {
  return (
    <div className={cn("relative aspect-square overflow-hidden rounded-lg bg-muted", className)}>
      {path ? (
        <Image
          src={productImageUrl(path)}
          alt={alt}
          fill
          sizes={sizes}
          loading={priority ? "eager" : undefined}
          fetchPriority={priority ? "high" : undefined}
          className="object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground/40">
          <BikeIcon className="size-1/3" aria-hidden="true" />
          <span className="sr-only">{alt} (belum ada foto)</span>
        </div>
      )}
    </div>
  );
}
