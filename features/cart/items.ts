import type { CartItem, CartLine } from "./types";

/** Max quantity per variant in a cart. */
export const MAX_PER_ITEM = 10;
/** Max distinct variants in a cart (matches merge_guest_cart's limit). */
export const MAX_CART_LINES = 50;

const clamp = (n: number) => Math.min(Math.max(Math.trunc(n), 1), MAX_PER_ITEM);

/** Adds a variant (or increases its quantity), clamped to 1..MAX_PER_ITEM. */
export function addItem(items: CartItem[], variantId: string, quantity: number): CartItem[] {
  if (!Number.isFinite(quantity) || quantity < 1) return items;
  const existing = items.find((i) => i.variantId === variantId);
  if (existing) {
    return items.map((i) =>
      i.variantId === variantId ? { ...i, quantity: clamp(i.quantity + quantity) } : i,
    );
  }
  if (items.length >= MAX_CART_LINES) return items;
  return [...items, { variantId, quantity: clamp(quantity) }];
}

/** Sets a variant's quantity; 0 or less removes it. */
export function setItemQuantity(
  items: CartItem[],
  variantId: string,
  quantity: number,
): CartItem[] {
  if (!Number.isFinite(quantity) || quantity < 1) return removeItem(items, variantId);
  return items.map((i) => (i.variantId === variantId ? { ...i, quantity: clamp(quantity) } : i));
}

export function removeItem(items: CartItem[], variantId: string): CartItem[] {
  return items.filter((i) => i.variantId !== variantId);
}

/** Total units in the cart (for the badge). */
export function countItems(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

/** Purchasable lines: enough stock for the requested quantity. */
export function isPurchasable(line: CartLine): boolean {
  return line.available >= line.quantity;
}

/** Subtotal of purchasable lines only. */
export function subtotal(lines: CartLine[]): number {
  return lines.filter(isPurchasable).reduce((sum, l) => sum + l.price * l.quantity, 0);
}
