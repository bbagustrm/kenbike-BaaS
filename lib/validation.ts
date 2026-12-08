import { z } from "zod";

import type { ActionState } from "./action-state";

export function validationError(error: z.ZodError, values?: Record<string, string>): ActionState {
  return {
    status: "error",
    message: "Periksa kembali isian kamu.",
    fieldErrors: z.flattenError(error).fieldErrors as ActionState["fieldErrors"],
    values: values && withoutSecrets(values),
  };
}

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
export const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { error: `${label} maksimal ${max} karakter` })
    .nullish()
    .transform((v) => v || null);
