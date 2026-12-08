import "server-only";

import { emailEnv } from "@/lib/env/server";
import { errorMessage, log } from "@/lib/log";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Log category, e.g. "chat_reply". */
  tag: string;
};

/**
 * Sends email via the Resend REST API. Never throws: notifications must not fail the
 * main action. Without RESEND_API_KEY it only logs. MAIL_DEV_TO redirects all mail to
 * one inbox (original recipient in the subject).
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  let env: ReturnType<typeof emailEnv>;
  try {
    env = emailEnv();
  } catch (error) {
    log("error", "email.env_invalid", { message: errorMessage(error) });
    return false;
  }
  if (!env.RESEND_API_KEY) {
    log("info", "email.skipped", { tag: message.tag, reason: "RESEND_API_KEY kosong" });
    return false;
  }

  const to = env.MAIL_DEV_TO ?? message.to;
  const subject = env.MAIL_DEV_TO ? `[DEV → ${message.to}] ${message.subject}` : message.subject;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [to],
        subject: subject.slice(0, 250),
        html: message.html,
        text: message.text,
        tags: [{ name: "type", value: message.tag }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      log("error", "email.failed", {
        tag: message.tag,
        status: res.status,
        body: body.slice(0, 300),
      });
      return false;
    }
    log("info", "email.sent", { tag: message.tag, redirected: Boolean(env.MAIL_DEV_TO) });
    return true;
  } catch (error) {
    log("error", "email.failed", { tag: message.tag, message: errorMessage(error) });
    return false;
  }
}
