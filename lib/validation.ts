import type { useTranslations } from "next-intl";
import { z } from "zod";

/**
 * Translator for the Validation namespace. Schemas are factories taking it, so client
 * forms (useTranslations) and Server Actions (getTranslations) share the same rules.
 */
export type ValidationT = ReturnType<typeof useTranslations<"Validation">>;

/** Drops secret fields before form values go back to the client. */
export function withoutSecrets(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !/password/i.test(key)));
}

/** Text fields from FormData (Files ignored) for Zod validation. */
export function formDataToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

/**
 * Optional text: empty → null. Also accepts null, because client forms send parsed
 * output that the Server Action parses again.
 */
export const optionalText = (max: number, error?: string) =>
  z
    .string()
    .trim()
    .max(max, { error })
    .nullish()
    .transform((v) => v || null);
