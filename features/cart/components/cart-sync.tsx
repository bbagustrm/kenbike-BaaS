"use client";

import { useEffect } from "react";

import { syncCartSession, useCartStore } from "../store";

/**
 * Bridges the server-read session to the cart store. The server re-renders it after
 * sign-in/out, so a userId change triggers a sync.
 */
export function CartSync({ userId }: { userId: string | null }) {
  const hydrated = useCartStore((s) => s.hydrated);

  useEffect(() => {
    // Read localStorage after mount (persist uses skipHydration).
    void Promise.resolve(useCartStore.persist.rehydrate()).then(() =>
      useCartStore.setState({ hydrated: true }),
    );
  }, []);

  useEffect(() => {
    if (hydrated) void syncCartSession(userId);
  }, [hydrated, userId]);

  return null;
}
