import "server-only";

import { localized } from "@/i18n/content";
import { getPathname } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";
import { accountLanguage } from "@/lib/auth/language";
import { sendEmail } from "@/lib/email/send";
import {
  adminNewMessageEmail,
  chatReplyEmail,
  commentReplyEmail,
  orderCancelledEmail,
  refundCompletedEmail,
  reviewReplyEmail,
} from "@/lib/email/templates";
import { emailEnv } from "@/lib/env/server";
import { publicEnv } from "@/lib/env/public";
import { errorMessage, log } from "@/lib/log";
import { opsAlert } from "@/lib/ops-alert";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Email notifications and admin alerts (#102). Called via `after()` once the main
 * action is done; each function swallows its own errors so notifications never fail
 * or slow down the user's action.
 */

/** Absolute link to a page in the reader's language ("/account" → ".../en/account"). */
const url = (href: string, locale: Locale) =>
  new URL(getPathname({ href, locale }), publicEnv.NEXT_PUBLIC_SITE_URL).toString();

/** Where to email an account, and in which language (the one it last used on the site). */
async function recipientOf(profileId: string): Promise<{ email: string; locale: Locale } | null> {
  const { data } = await createAdminClient().auth.admin.getUserById(profileId);
  if (!data.user?.email) return null;
  return { email: data.user.email, locale: accountLanguage(data.user.user_metadata) };
}

async function safely(event: string, run: () => Promise<void>) {
  try {
    await run();
  } catch (error) {
    log("error", `notify.${event}_failed`, { message: errorMessage(error) });
  }
}

/** Admin chat reply → email the buyer (max 1 per 15 min, skipped if they're viewing it). */
export function notifyChatReply(conversationId: string, preview: string) {
  return safely("chat_reply", async () => {
    const admin = createAdminClient();
    const { data: allowed } = await admin.rpc("claim_chat_email", {
      p_conversation_id: conversationId,
      p_recipient: "customer",
    });
    if (!allowed) return;
    const { data: c } = await admin
      .from("conversations")
      .select("customer_id, subject")
      .eq("id", conversationId)
      .single();
    const to = c ? await recipientOf(c.customer_id) : null;
    if (!c || !to) return;
    await sendEmail({
      to: to.email,
      tag: "chat_reply",
      ...chatReplyEmail(to.locale, {
        subject: c.subject,
        preview,
        url: url(`/account/messages/${conversationId}`, to.locale),
      }),
    });
  });
}

/** Buyer message → Discord and optional admin email, max 1 per 15 min per conversation. */
export function notifyAdminNewMessage(conversationId: string, preview: string) {
  return safely("admin_message", async () => {
    const admin = createAdminClient();
    const { data: allowed } = await admin.rpc("claim_chat_email", {
      p_conversation_id: conversationId,
      p_recipient: "admin",
    });
    if (!allowed) return;
    const { data: c } = await admin
      .from("conversations")
      .select("subject, customer:profiles (full_name)")
      .eq("id", conversationId)
      .single();
    if (!c) return;
    const customerName = c.customer?.full_name?.trim() || "Pembeli";
    // ADMIN_NOTIFY_EMAIL is an address, not an account, so it gets the default language.
    const locale = routing.defaultLocale;
    const link = url(`/admin/messages/${conversationId}`, locale);
    await opsAlert("Pesan baru dari pembeli", {
      dari: customerName,
      topik: c.subject,
      pesan: preview.slice(0, 200),
      link,
    });
    const to = emailEnv().ADMIN_NOTIFY_EMAIL;
    if (to) {
      await sendEmail({
        to,
        tag: "admin_message",
        ...adminNewMessageEmail(locale, { customerName, subject: c.subject, preview, url: link }),
      });
    }
  });
}

/** Paid order cancelled → email the buyer (asking for bank details if missing). */
export function notifyOrderCancelled(orderId: string, byAdmin: boolean) {
  return safely("order_cancelled", async () => {
    const admin = createAdminClient();
    const { data: o } = await admin
      .from("orders")
      .select("order_number, profile_id, refund:refunds (amount, status)")
      .eq("id", orderId)
      .single();
    const to = o ? await recipientOf(o.profile_id) : null;
    if (!o || !o.refund || !to) return;
    await sendEmail({
      to: to.email,
      tag: "order_cancelled",
      ...orderCancelledEmail(to.locale, {
        orderNumber: o.order_number,
        amount: o.refund.amount,
        byAdmin,
        needsAccount: o.refund.status === "awaiting_account",
        url: url(`/account/orders/${encodeURIComponent(o.order_number)}`, to.locale),
      }),
    });
  });
}

/** Refund completed → email the buyer. */
export function notifyRefundCompleted(orderId: string) {
  return safely("refund_completed", async () => {
    const { data: o } = await createAdminClient()
      .from("orders")
      .select("order_number, profile_id, refund:refunds (amount)")
      .eq("id", orderId)
      .single();
    const to = o ? await recipientOf(o.profile_id) : null;
    if (!o || !o.refund || !to) return;
    await sendEmail({
      to: to.email,
      tag: "refund_completed",
      ...refundCompletedEmail(to.locale, {
        orderNumber: o.order_number,
        amount: o.refund.amount,
        url: url(`/account/orders/${encodeURIComponent(o.order_number)}`, to.locale),
      }),
    });
  });
}

/** Admin reply to a review → email the reviewer (imported reviews skipped). */
export function notifyReviewReply(reviewId: string, reply: string) {
  return safely("review_reply", async () => {
    const { data: r } = await createAdminClient()
      .from("reviews")
      .select("profile_id, products:review_products (product:products (name, name_en, slug))")
      .eq("id", reviewId)
      .single();
    const product = r?.products[0]?.product;
    const to = r?.profile_id ? await recipientOf(r.profile_id) : null;
    if (!r || !product || !to) return;
    await sendEmail({
      to: to.email,
      tag: "review_reply",
      ...reviewReplyEmail(to.locale, {
        productName: localized(to.locale, product.name, product.name_en),
        reply,
        url: `${url(`/products/${product.slug}`, to.locale)}#ulasan`,
      }),
    });
  });
}

/** Admin answer to a product question → email the asker (not when the admin asked). */
export function notifyCommentReply(parentCommentId: string, reply: string) {
  return safely("comment_reply", async () => {
    const { data: c } = await createAdminClient()
      .from("product_comments")
      .select(
        "profile_id, author:profiles!product_comments_profile_id_fkey (role), product:products (name, name_en, slug)",
      )
      .eq("id", parentCommentId)
      .single();
    if (!c?.profile_id || !c.product || c.author?.role === "admin") return;
    const to = await recipientOf(c.profile_id);
    if (!to) return;
    await sendEmail({
      to: to.email,
      tag: "comment_reply",
      ...commentReplyEmail(to.locale, {
        productName: localized(to.locale, c.product.name, c.product.name_en),
        reply,
        url: `${url(`/products/${c.product.slug}`, to.locale)}#komentar`,
      }),
    });
  });
}
