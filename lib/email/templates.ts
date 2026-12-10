import { createTranslator, type Messages } from "next-intl";

import type { Locale } from "@/i18n/routing";
import { formatRupiah } from "@/lib/format";
import en from "@/messages/en.json";
import id from "@/messages/id.json";

// Emails use the recipient's language, not the page's, and are sent after the response,
// so they get a plain translator instead of getTranslations.
const MESSAGES: Record<Locale, Messages> = { id, en };

function emailT(locale: Locale) {
  return createTranslator({ locale, messages: MESSAGES[locale], namespace: "Email" });
}

/** Escapes text for email HTML (messages, names, etc. come from users). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Layout = {
  locale: Locale;
  title: string;
  /** Plain-text paragraphs (escaped). */
  paragraphs: string[];
  /** Optional quote, e.g. a message excerpt. */
  quote?: string;
  cta: { label: string; url: string };
  footer: string;
};

/** Simple email HTML (tables + inline styles for Gmail/Outlook) plus a text version. */
export function renderEmail({ locale, title, paragraphs, quote, cta, footer }: Layout) {
  const p = (text: string) =>
    `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#374151">${escapeHtml(text)}</p>`;
  const html = `<!doctype html>
<html lang="${locale}"><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:28px">
<tr><td>
<p style="margin:0 0 20px;font-size:18px;font-weight:bold;color:#111827">KenBike</p>
<h1 style="margin:0 0 16px;font-size:20px;color:#111827">${escapeHtml(title)}</h1>
${paragraphs.map(p).join("\n")}
${
  quote
    ? `<blockquote style="margin:0 0 16px;padding:10px 14px;border-left:3px solid #d1d5db;background:#f9fafb;color:#4b5563;font-size:14px;white-space:pre-line">${escapeHtml(quote)}</blockquote>`
    : ""
}
<p style="margin:20px 0"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:bold">${escapeHtml(cta.label)}</a></p>
<p style="margin:24px 0 0;font-size:12px;color:#9ca3af">${escapeHtml(footer)}</p>
</td></tr></table>
</td></tr></table>
</body></html>`;
  const text = [
    title,
    "",
    ...paragraphs,
    ...(quote ? ["", `"${quote}"`] : []),
    "",
    `${cta.label}: ${cta.url}`,
  ].join("\n");
  return { html, text };
}

const clip = (text: string, max = 300) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function chatReplyEmail(
  locale: Locale,
  input: { subject: string; preview: string; url: string },
) {
  const t = emailT(locale);
  return {
    subject: t("chatReply.subject", { subject: clip(input.subject, 80) }),
    ...renderEmail({
      locale,
      title: t("chatReply.title"),
      paragraphs: [t("chatReply.body", { subject: input.subject })],
      quote: clip(input.preview),
      cta: { label: t("chatReply.cta"), url: input.url },
      footer: t("footer"),
    }),
  };
}

export function orderCancelledEmail(
  locale: Locale,
  input: {
    orderNumber: string;
    amount: number;
    byAdmin: boolean;
    needsAccount: boolean;
    url: string;
  },
) {
  const t = emailT(locale);
  const subject = t("orderCancelled.subject", { orderNumber: input.orderNumber });
  return {
    subject,
    ...renderEmail({
      locale,
      title: subject,
      paragraphs: [
        input.byAdmin ? t("orderCancelled.byAdmin") : t("orderCancelled.byBuyer"),
        t("orderCancelled.refund", { amount: formatRupiah(input.amount) }),
        input.needsAccount ? t("orderCancelled.needsAccount") : t("orderCancelled.hasAccount"),
      ],
      cta: {
        label: input.needsAccount ? t("orderCancelled.ctaAccount") : t("orderCancelled.ctaOrder"),
        url: input.url,
      },
      footer: t("footer"),
    }),
  };
}

export function refundCompletedEmail(
  locale: Locale,
  input: { orderNumber: string; amount: number; url: string },
) {
  const t = emailT(locale);
  return {
    subject: t("refundCompleted.subject", { orderNumber: input.orderNumber }),
    ...renderEmail({
      locale,
      title: t("refundCompleted.title"),
      paragraphs: [
        t("refundCompleted.body", {
          amount: formatRupiah(input.amount),
          orderNumber: input.orderNumber,
        }),
        t("refundCompleted.proof"),
      ],
      cta: { label: t("refundCompleted.cta"), url: input.url },
      footer: t("footer"),
    }),
  };
}

export function reviewReplyEmail(
  locale: Locale,
  input: { productName: string; reply: string; url: string },
) {
  const t = emailT(locale);
  return {
    subject: t("reviewReply.subject", { product: clip(input.productName, 80) }),
    ...renderEmail({
      locale,
      title: t("reviewReply.title"),
      paragraphs: [t("reviewReply.body", { product: input.productName })],
      quote: clip(input.reply),
      cta: { label: t("reviewReply.cta"), url: input.url },
      footer: t("footer"),
    }),
  };
}

export function commentReplyEmail(
  locale: Locale,
  input: { productName: string; reply: string; url: string },
) {
  const t = emailT(locale);
  return {
    subject: t("commentReply.subject", { product: clip(input.productName, 80) }),
    ...renderEmail({
      locale,
      title: t("commentReply.title"),
      paragraphs: [t("commentReply.body", { product: input.productName })],
      quote: clip(input.reply),
      cta: { label: t("commentReply.cta"), url: input.url },
      footer: t("footer"),
    }),
  };
}

export function adminNewMessageEmail(
  locale: Locale,
  input: { customerName: string; subject: string; preview: string; url: string },
) {
  const t = emailT(locale);
  return {
    subject: t("adminNewMessage.subject", {
      name: clip(input.customerName, 60),
      subject: clip(input.subject, 60),
    }),
    ...renderEmail({
      locale,
      title: t("adminNewMessage.title"),
      paragraphs: [t("adminNewMessage.body", { name: input.customerName, subject: input.subject })],
      quote: clip(input.preview),
      cta: { label: t("adminNewMessage.cta"), url: input.url },
      footer: t("adminNewMessage.footer"),
    }),
  };
}
