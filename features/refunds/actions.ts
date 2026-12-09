"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { assertAdminAction } from "@/features/admin/guard";
import { notifyOrderCancelled, notifyRefundCompleted } from "@/features/notifications/notify";
import type { ActionState } from "@/lib/action-state";
import { getCurrentUser } from "@/lib/auth/session";
import { dbErrorMessage } from "@/lib/db-errors";
import { rateLimit } from "@/lib/rate-limit";
import { getValidationT, serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";

import { cancelPaidOrder } from "./cancel";
import { refundMessages } from "./messages";
import { postRefundMessage } from "./notify";
import {
  accountSchema,
  cancelSchema,
  completeSchema,
  isRefundProofPath,
  REFUND_PROOF_BUCKET,
  type RefundAccount,
} from "./schemas";

const uuid = z.uuid();

async function invalid(): Promise<ActionState> {
  return { status: "error", message: await serverError("db.order_not_found") };
}

async function firstIssue(error: z.ZodError): Promise<ActionState> {
  const message = error.issues[0]?.message ?? (await serverError("checkForm"));
  return { status: "error", message };
}

async function done(
  key: "cancelledByBuyer" | "cancelledAccountFailed" | "accountSaved" | "completed",
): Promise<ActionState> {
  const t = await getTranslations("Refunds.notices");
  return { status: "success", message: t(key) };
}

/** Admin: cancel a paid order and create a refund (optionally without restocking). */
export async function adminCancelOrder(
  orderId: string,
  input: { reason: string; restock: boolean },
): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(orderId).success) return invalid();
  const parsed = cancelSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);

  const result = await cancelPaidOrder({ orderId, ...parsed.data, actor: "admin" });
  if (result.status === "success") after(() => notifyOrderCancelled(orderId, true));
  if (result.status === "success" && result.amount !== undefined) {
    await postRefundMessage(
      orderId,
      refundMessages.cancelled({
        actor: "admin",
        reason: parsed.data.reason,
        amount: result.amount,
      }),
    );
  }
  refresh();
  return { status: result.status, message: result.message };
}

/** Buyer: cancel their own paid order (always restocks). */
export async function customerCancelOrder(
  orderId: string,
  input: { reason: string; account?: RefundAccount },
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  if (!uuid.safeParse(orderId).success) return invalid();
  const parsed = cancelSchema(await getValidationT()).safeParse({
    reason: input.reason,
    restock: true,
  });
  if (!parsed.success) return firstIssue(parsed.error);
  // Validate bank details before cancelling so no order is cancelled without them.
  const account = accountSchema(await getValidationT()).safeParse(input.account ?? {});
  if (!account.success) return firstIssue(account.error);
  if (!(await rateLimit("cancelOrder", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const result = await cancelPaidOrder({ orderId, ...parsed.data, actor: "customer" });
  if (result.status === "error") return result;

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_refund_account", {
    p_order_id: orderId,
    p_bank_name: account.data.bankName,
    p_account_number: account.data.accountNumber,
    p_account_holder: account.data.accountHolder,
  });
  if (result.amount !== undefined) {
    await postRefundMessage(
      orderId,
      refundMessages.cancelled({
        actor: "customer",
        reason: parsed.data.reason,
        amount: result.amount,
        account: error ? null : account.data,
      }),
    );
  }
  after(() => notifyOrderCancelled(orderId, false));
  refresh();
  // The order is cancelled either way; only the bank details may need re-entering.
  return done(error ? "cancelledAccountFailed" : "cancelledByBuyer");
}

/** Saves refund bank details (admin or the order's buyer; the RPC checks). */
export async function saveRefundAccount(
  orderId: string,
  input: { bankName: string; accountNumber: string; accountHolder: string },
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  if (!uuid.safeParse(orderId).success) return invalid();
  if (user.role !== "admin" && !(await rateLimit("refundAccount", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }
  const parsed = accountSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_refund_account", {
    p_order_id: orderId,
    p_bank_name: parsed.data.bankName,
    p_account_number: parsed.data.accountNumber,
    p_account_holder: parsed.data.accountHolder,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  await postRefundMessage(orderId, refundMessages.accountSaved(parsed.data));

  refresh();
  return done("accountSaved");
}

/**
 * Admin: mark a refund complete. The proof is already in Storage (admin policy); this
 * only validates and records its path.
 */
export async function completeRefund(
  orderId: string,
  input: { proofPath: string | null; note: string },
): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(orderId).success) return invalid();
  const parsed = completeSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  if (parsed.data.proofPath && !isRefundProofPath(orderId, parsed.data.proofPath)) {
    const t = await getTranslations("Refunds.notices");
    return { status: "error", message: t("proofInvalid") };
  }

  const supabase = await createClient();
  const { data: refund, error } = await supabase.rpc("complete_refund", {
    p_order_id: orderId,
    p_proof_path: parsed.data.proofPath ?? "",
    p_note: parsed.data.note ?? "",
  });
  if (error) {
    if (parsed.data.proofPath) {
      await supabase.storage.from(REFUND_PROOF_BUCKET).remove([parsed.data.proofPath]);
    }
    return { status: "error", message: await dbErrorMessage(error) };
  }
  await postRefundMessage(
    orderId,
    refundMessages.completed({
      amount: refund.amount,
      at: refund.processed_at ?? new Date().toISOString(),
      account:
        refund.bank_name && refund.account_number && refund.account_holder
          ? {
              bankName: refund.bank_name,
              accountNumber: refund.account_number,
              accountHolder: refund.account_holder,
            }
          : null,
    }),
  );

  after(() => notifyRefundCompleted(orderId));
  refresh();
  return done("completed");
}
