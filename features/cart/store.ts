"use client";

import type { useTranslations } from "next-intl";
import { toast } from "sonner";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  addOrderItemsToCart,
  changeUserCart,
  getGuestCartLines,
  getUserCart,
  syncGuestCart,
} from "./actions";
import { addItem, MAX_PER_ITEM, setItemQuantity } from "./items";
import type { CartItem, CartLine, CartResult } from "./types";

type CartState = {
  /** Guest cart, the only part persisted to localStorage. */
  guestItems: CartItem[];
  /** localStorage has been read (the badge waits for it to avoid a hydration mismatch). */
  hydrated: boolean;
  /** undefined = unknown, null = guest, string = signed-in user id. */
  userId: string | null | undefined;
  /** Enriched lines (price, name, stock); null = not loaded yet. */
  lines: CartLine[] | null;
  pending: boolean;
  drawerOpen: boolean;
};

export const useCartStore = create<CartState>()(
  persist(
    (): CartState => ({
      guestItems: [],
      hydrated: false,
      userId: undefined,
      lines: null,
      pending: false,
      drawerOpen: false,
    }),
    {
      name: "kenbike-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ guestItems: s.guestItems }),
      // Old or corrupt version: start with an empty cart.
      migrate: () => ({ guestItems: [] }),
      // Rehydrated manually after mount (CartSync) so the first client render matches the server.
      skipHydration: true,
    },
  ),
);

const set = useCartStore.setState;
const get = useCartStore.getState;

type NoticeT = ReturnType<typeof useTranslations<"Cart.notices">>;

/**
 * Toast texts in the page's language. This module isn't a component, so CartSync
 * (mounted on every shop page) hands over its translator before any cart action.
 */
let notice: NoticeT | undefined;

export function setCartTranslator(t: NoticeT) {
  notice = t;
}

/** Ignore stale responses when a newer request exists (e.g. rapid clicks). */
let requestId = 0;

async function run(task: () => Promise<CartResult>): Promise<CartResult> {
  const id = ++requestId;
  set({ pending: true });
  try {
    const result = await task();
    if (id === requestId) {
      if (result.lines) set({ lines: result.lines });
      set({ pending: false });
    }
    return result;
  } catch {
    if (id === requestId) set({ pending: false });
    return { status: "error", message: notice?.("loadFailed") };
  }
}

const refreshGuest = (items: CartItem[]) =>
  run(() =>
    items.length > 0 ? getGuestCartLines(items) : Promise.resolve({ status: "success", lines: [] }),
  );

/**
 * Called when the session becomes known or changes (see CartSync). Signing in with a
 * non-empty guest cart runs merge_guest_cart: a non-empty account cart is kept, an
 * empty one receives the guest items. The guest cart is then cleared, so the cart is
 * empty after sign-out.
 */
export async function syncCartSession(userId: string | null) {
  set({ userId, lines: null });
  if (!userId) {
    await refreshGuest(get().guestItems);
    return;
  }

  const guest = get().guestItems;
  if (guest.length === 0) {
    await run(getUserCart);
    return;
  }

  const result = await run(() => syncGuestCart(guest));
  if (result.status === "error") {
    toast.error(result.message);
    return;
  }
  set({ guestItems: [] });
  if ("outcome" in result && result.outcome === "kept") {
    toast.info(notice?.("keptTitle"), { description: notice?.("keptDescription") });
  } else {
    toast.success(notice?.("moved"));
  }
}

/** Add to cart from the product page. */
export async function addToCart(variantId: string, quantity: number): Promise<CartResult> {
  if (get().userId) {
    const result = await run(() => changeUserCart({ variantId, quantity }, "add"));
    if (result.status === "success" && result.message) toast.info(result.message);
    return result;
  }
  const next = addItem(get().guestItems, variantId, quantity);
  if (next === get().guestItems) {
    return { status: "error", message: notice?.("full") };
  }
  set({ guestItems: next });
  const result = await refreshGuest(next);
  if (result.status === "error") return result;

  // Like the DB cart: quantity is capped by available stock.
  const line = result.lines?.find((l) => l.variantId === variantId);
  if (!line || line.available <= 0) {
    await setCartQuantity(variantId, 0);
    return { status: "error", message: notice?.("soldOut") };
  }
  if (line.quantity > line.available) {
    await setCartQuantity(variantId, line.available);
    toast.info(notice?.("stockLeft", { count: line.available }));
  } else if (line.quantity >= MAX_PER_ITEM) {
    toast.info(notice?.("maxPerItem", { max: MAX_PER_ITEM }));
  }
  return result;
}

/** Change quantity from the cart; 0 removes. */
export async function setCartQuantity(variantId: string, quantity: number): Promise<CartResult> {
  if (get().userId) {
    const result = await run(() => changeUserCart({ variantId, quantity }, "set"));
    if (result.status === "error") toast.error(result.message);
    else if (result.message) toast.info(result.message);
    return result;
  }
  const next = setItemQuantity(get().guestItems, variantId, quantity);
  set({
    guestItems: next,
    // Update the UI now; full data follows from the server.
    lines:
      get().lines?.flatMap((l) => {
        const item = next.find((i) => i.variantId === l.variantId);
        return item ? [{ ...l, quantity: item.quantity }] : [];
      }) ?? null,
  });
  return refreshGuest(next);
}

export const removeFromCart = (variantId: string) => setCartQuantity(variantId, 0);

export const setCartDrawerOpen = (open: boolean) => set({ drawerOpen: open });

/** "Buy again" from order history (signed-in only), then open the cart drawer. */
export async function buyAgain(orderNumber: string): Promise<CartResult> {
  const result = await run(() => addOrderItemsToCart(orderNumber));
  if (result.status === "error") toast.error(result.message);
  else {
    toast.success(result.message);
    set({ drawerOpen: true });
  }
  return result;
}

/** create_order empties the DB cart; mirror that without waiting for a sync. */
export const markCartOrdered = () => set({ lines: [] });
