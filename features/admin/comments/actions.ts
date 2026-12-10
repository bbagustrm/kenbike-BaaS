"use server";

import { refresh } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { postComment } from "@/features/comments/actions";
import type { ActionState } from "@/lib/action-state";
import { dbErrorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import { assertAdminAction } from "../guard";

const uuid = z.uuid();

async function commentNotFound(): Promise<ActionState> {
  const t = await getTranslations("Admin.comments.notices");
  return { status: "error", message: t("notFound") };
}

/** Admin reply to a top-level comment (shown with an Admin badge on the product page). */
export async function adminReplyComment(
  productId: string,
  commentId: string,
  body: string,
): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const result = await postComment(productId, body, commentId);
  if (result.status === "error") return { status: "error", message: result.message };
  refresh();
  const t = await getTranslations("Admin.comments.notices");
  return { status: "success", message: t("replySent") };
}

export async function setCommentHidden(commentId: string, hidden: boolean): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(commentId).success) return commentNotFound();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_comment_hidden", {
    p_comment_id: commentId,
    p_hidden: hidden,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  refresh();
  const t = await getTranslations("Admin.comments.notices");
  return { status: "success", message: hidden ? t("hidden") : t("shown") };
}

/** Permanent delete (replies included). */
export async function deleteComment(commentId: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(commentId).success) return commentNotFound();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_comment", { p_comment_id: commentId });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  refresh();
  const t = await getTranslations("Admin.comments.notices");
  return { status: "success", message: t("deleted") };
}
