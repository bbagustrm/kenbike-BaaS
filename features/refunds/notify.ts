import "server-only";

import { log } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Posts a system message to the order chat (created if missing) with the service role.
 * Failures are logged and never fail the main action.
 */
export async function postRefundMessage(orderId: string, body: string): Promise<void> {
  const { error } = await createAdminClient().rpc("post_system_message", {
    p_order_id: orderId,
    p_body: body,
  });
  if (error) log("error", "refund.chat_message_failed", { orderId, message: error.message });
}
