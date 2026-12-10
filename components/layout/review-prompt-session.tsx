import { ReviewPrompt } from "@/features/reviews/components/review-prompt";
import { ClientMessages } from "@/i18n/client-messages";
import { listPendingReviewOrders } from "@/features/reviews/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { log } from "@/lib/log";

/**
 * "Order delivered" modal for signed-in buyers. Reads the session, so it renders
 * inside <Suspense>; a failure here must not break the navbar.
 */
export async function ReviewPromptSession() {
  const user = await getCurrentUser();
  if (!user || user.role === "admin") return null;
  const orders = await listPendingReviewOrders(true).catch((error: unknown) => {
    log("warn", "reviews.prompt_failed", { message: String(error) });
    return [];
  });
  if (orders.length === 0) return null;
  // The form's messages ship only to buyers who actually see the prompt.
  return (
    <ClientMessages namespaces={["ReviewForm"]}>
      <ReviewPrompt orders={orders} userId={user.id} />
    </ClientMessages>
  );
}
