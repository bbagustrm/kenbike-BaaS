"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";

import { assertAdminAction } from "@/features/admin/guard";
import { notifyAdminNewMessage, notifyChatReply } from "@/features/notifications/notify";
import { redirect } from "@/i18n/navigation";
import type { ActionState } from "@/lib/action-state";
import { getCurrentUser } from "@/lib/auth/session";
import { dbErrorMessage } from "@/lib/db-errors";
import { rateLimit } from "@/lib/rate-limit";
import { getValidationT, serverError } from "@/lib/server-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";

import { listMessages } from "./queries";
import {
  type Attachment,
  type ChatMessage,
  type ConversationStatus,
  sendSchema,
  startSchema,
  toChatMessage,
} from "./schemas";

const uuid = z.uuid();
type SendResult =
  { status: "success"; message: ChatMessage } | { status: "error"; message: string };

/**
 * Sends a message (the conversation's buyer or an admin; the RPC decides the role).
 * Attachments are already in Storage; only their metadata is passed here.
 */
export async function sendChatMessage(
  conversationId: string,
  input: { body: string; attachments: Attachment[] },
): Promise<SendResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  if (!uuid.safeParse(conversationId).success) {
    return { status: "error", message: await serverError("db.conversation_not_found") };
  }
  const parsed = sendSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? (await serverError("checkForm"));
    return { status: "error", message };
  }
  if (!(await rateLimit("chatMessage", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_message", {
    p_conversation_id: conversationId,
    p_body: parsed.data.body,
    p_attachments: parsed.data.attachments as unknown as Json,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  const message = toChatMessage(data);
  const preview = message.body || "📎 Lampiran";
  // After responding: email the buyer (admin reply) or alert admins (buyer message).
  after(() =>
    message.senderRole === "admin"
      ? notifyChatReply(conversationId, preview)
      : notifyAdminNewMessage(conversationId, preview),
  );
  return { status: "success", message };
}

/** Loads older messages (upward infinite scroll). */
export async function loadOlderMessages(
  conversationId: string,
  before: string,
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
  if (!uuid.safeParse(conversationId).success || Number.isNaN(Date.parse(before))) {
    return { messages: [], hasMore: false };
  }
  return listMessages(conversationId, before);
}

/** Marks the conversation read for the caller (unread badge). */
export async function markConversationRead(conversationId: string): Promise<void> {
  if (!uuid.safeParse(conversationId).success) return;
  const supabase = await createClient();
  await supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });
}

/** Admin: close or reopen a conversation. */
export async function setConversationStatus(
  conversationId: string,
  status: ConversationStatus,
): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(conversationId).success) {
    return { status: "error", message: await serverError("db.conversation_not_found") };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_conversation_status", {
    p_conversation_id: conversationId,
    p_status: status,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  refresh();
  const t = await getTranslations("Chat.notices");
  return { status: "success", message: t(status === "closed" ? "closed" : "reopened") };
}

/** Buyer: start a general chat (topic + first message), then open it. */
export async function startConversation(input: {
  subject: string;
  body: string;
}): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  const parsed = startSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? (await serverError("checkForm"));
    return { status: "error", message };
  }
  if (!(await rateLimit("chatStart", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const supabase = await createClient();
  const { data: conversation, error } = await supabase.rpc("start_conversation", {
    p_subject: parsed.data.subject,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  const { error: sendError } = await supabase.rpc("send_message", {
    p_conversation_id: conversation.id,
    p_body: parsed.data.body,
  });
  if (sendError) return { status: "error", message: await dbErrorMessage(sendError) };

  after(() => notifyAdminNewMessage(conversation.id, parsed.data.body));
  redirect({ href: `/account/messages/${conversation.id}`, locale: await getLocale() });
}

/** Buyer: open (or create) the chat for one of their orders. */
export async function openOrderConversation(orderId: string): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  if (!uuid.safeParse(orderId).success) {
    return { status: "error", message: await serverError("db.order_not_found") };
  }
  if (!(await rateLimit("chatStart", user.id))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_conversation", {
    p_subject: "",
    p_order_id: orderId,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  redirect({ href: `/account/messages/${data.id}`, locale: await getLocale() });
}

/**
 * Admin: open (or create) the chat for an order, e.g. to ask for refund bank details.
 * The conversation belongs to the order's buyer.
 */
export async function adminOpenOrderConversation(orderId: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  if (!uuid.safeParse(orderId).success) {
    return { status: "error", message: await serverError("db.order_not_found") };
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("profile_id, order_number")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { status: "error", message: await serverError("db.order_not_found") };

  await admin.from("conversations").upsert(
    {
      customer_id: order.profile_id,
      order_id: orderId,
      subject: `Pesanan ${order.order_number}`,
    },
    { onConflict: "order_id", ignoreDuplicates: true },
  );
  const { data: conversation } = await admin
    .from("conversations")
    .select("id")
    .eq("order_id", orderId)
    .single();
  if (!conversation) {
    const t = await getTranslations("Chat.notices");
    return { status: "error", message: t("openFailed") };
  }
  redirect({ href: `/admin/messages/${conversation.id}`, locale: await getLocale() });
}
