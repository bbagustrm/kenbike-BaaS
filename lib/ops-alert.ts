import "server-only";

import { opsEnv } from "@/lib/env/server";
import { log } from "@/lib/log";

/**
 * Sends an ops alert to Discord when OPS_DISCORD_WEBHOOK_URL is set; otherwise only
 * logs. Never throws: alerts must not fail the webhook or main action.
 */
export async function opsAlert(title: string, details: Record<string, string | number> = {}) {
  log("warn", "ops.alert", { title, ...details });
  const url = opsEnv().OPS_DISCORD_WEBHOOK_URL;
  if (!url?.startsWith("https://discord.com/api/webhooks/")) return;

  const lines = Object.entries(details).map(([k, v]) => `**${k}**: ${v}`);
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: [`⚠️ ${title}`, ...lines].join("\n").slice(0, 1900) }),
      signal: AbortSignal.timeout(5_000),
    });
  } catch (error) {
    log("error", "ops.alert_failed", { message: String(error) });
  }
}
