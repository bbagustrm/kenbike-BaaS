/** Minimal cart item; price and name are always refetched from the server. */
export type CartItem = { variantId: string; quantity: number };

/** Cart line enriched with current product data. */
export type CartLine = CartItem & {
  productName: string;
  slug: string;
  /** e.g. "Merah / M"; empty for products without options. */
  variantLabel: string;
  sku: string;
  price: number;
  imagePath: string | null;
  /** Currently available stock (0 = sold out or discontinued). */
  available: number;
  preorderDays: number | null;
};

export type CartResult = {
  status: "success" | "error";
  message?: string;
  /** Latest cart (signed-in users); absent if it failed before reading the DB. */
  lines?: CartLine[];
};
