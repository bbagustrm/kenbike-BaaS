import "server-only";

import { type CommentReply, parseReplies } from "@/features/comments/types";
import { createClient } from "@/lib/supabase/server";

import { ADMIN_COMMENTS_PAGE_SIZE, type AdminCommentParams } from "./params";

type AdminCommentReply = CommentReply & { isHidden: boolean };

export type AdminComment = {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  authorName: string;
  authorEmail: string | null;
  body: string;
  isHidden: boolean;
  answered: boolean;
  createdAt: string;
  replies: AdminCommentReply[];
};

/** Top-level comments with their reply threads (admin RPC). */
export async function listAdminComments(params: AdminCommentParams) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_comments", {
    p_filter: params.filter,
    p_product_id: params.productId,
    p_q: params.q,
    p_limit: ADMIN_COMMENTS_PAGE_SIZE,
    p_offset: (params.page - 1) * ADMIN_COMMENTS_PAGE_SIZE,
  });
  if (error) throw new Error(`admin_list_comments: ${error.message}`);
  const total = data[0]?.total_count ?? 0;
  const comments: AdminComment[] = data.map((c) => ({
    id: c.id,
    productId: c.product_id,
    productName: c.product_name,
    productSlug: c.product_slug,
    authorName: c.author_name,
    authorEmail: c.author_email,
    body: c.body,
    isHidden: c.is_hidden,
    answered: c.answered,
    createdAt: c.created_at,
    replies: parseReplies(c.replies),
  }));
  return { comments, total, pageCount: Math.ceil(total / ADMIN_COMMENTS_PAGE_SIZE) };
}
