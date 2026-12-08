import { CartSync } from "@/features/cart";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Tells the cart store who the current user is. Reads the session, so it renders
 * inside <Suspense> and re-renders after sign-in/out.
 */
export async function CartSession() {
  const user = await getCurrentUser();
  return <CartSync userId={user?.id ?? null} />;
}
