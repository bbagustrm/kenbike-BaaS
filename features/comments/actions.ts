"use server";

import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import { notifyCommentReply } from "@/features/notifications/notify";

import { getCurrentUser } from "@/lib/auth/session";
import { dbErrorMessage } from "@/lib/db-errors";
import { rateLimit } from "@/lib/rate-limit";
import { getValidationT, serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";

import { commentSchema, type CommentReply } from "./types";

const uuid = z.uuid();

type PostCommentResult =
  | { status: "success"; comment: CommentReply }
  | { status: "error"; message: string; needsLogin?: boolean };

/**
 * Posts a comment (no parentId) or a one-level reply. Returns the new comment so it
 * shows without reloading the list.
 */
export async function postComment(
  productId: string,
  body: string,
  parentId?: string | null,
): Promise<PostCommentResult> {
  const t = await getTranslations("Comments");
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: t("needsLogin"), needsLogin: true };
  if (!uuid.safeParse(productId).success || (parentId && !uuid.safeParse(parentId).success)) {
    return { status: "error", message: t("notFound") };
  }
  const parsed = commentSchema(await getValidationT()).safeParse(body);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]!.message };
  if (!(await rateLimit("comment", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("post_product_comment", {
    p_product_id: productId,
    p_body: parsed.data,
    p_parent_id: parentId ?? undefined,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (parentId && user.role === "admin") {
    after(() => notifyCommentReply(parentId, parsed.data));
  }

  return {
    status: "success",
    comment: {
      id,
      authorName: user.fullName?.trim() || "Pengguna KenBike",
      authorIsAdmin: user.role === "admin",
      body: parsed.data,
      createdAt: new Date().toISOString(),
    },
  };
}
