type Level = "info" | "warn" | "error";

/** Keys that must never be logged (case-insensitive). */
const SENSITIVE =
  /(signature|token|secret|password|authorization|api_?key|server_?key|email|phone|address|va_number|bill_key|biller_code|card)/i;

/** Recursively redacts sensitive values (objects and arrays). */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [
      key,
      SENSITIVE.test(key) ? "[redacted]" : redact(v, depth + 1),
    ]),
  );
}

/**
 * Structured one-line JSON log (easy to search in Vercel logs) with sensitive data
 * redacted. `event` is a short name, e.g. "webhook.midtrans".
 */
export function log(level: Level, event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    level,
    event,
    at: new Date().toISOString(),
    ...(redact(data) as Record<string, unknown>),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

/** Log-safe error message. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
