/** Max photos per product (also the per-upload limit). */
export const MAX_PRODUCT_IMAGES = 30;

/** File path: products/<productId>/<uuid>.<ext> */
export function productImagePath(productId: string, id: string, ext: string) {
  return `products/${productId}/${id}.${ext}`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export function isProductImagePath(path: string, productId: string): boolean {
  return new RegExp(`^products/${productId}/${UUID}\\.(jpg|png|webp)$`).test(path);
}
