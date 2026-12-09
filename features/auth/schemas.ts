import { z } from "zod";

import type { ValidationT } from "@/lib/validation";

const email = (t: ValidationT) =>
  z
    .email({ error: t("emailInvalid") })
    .trim()
    .toLowerCase();

export const PASSWORD_MIN_LENGTH = 8;

/** New-password rules; shown as a live checklist under the field and enforced by Zod. */
export const PASSWORD_RULES = [
  { key: "passwordRuleLength", test: (v: string) => v.length >= PASSWORD_MIN_LENGTH },
  { key: "passwordRuleLetter", test: (v: string) => /\p{L}/u.test(v) },
  { key: "passwordRuleDigit", test: (v: string) => /\d/.test(v) },
] as const;

/** The rules with their labels, for PasswordField's checklist. */
export function passwordRules(t: ValidationT) {
  return PASSWORD_RULES.map((rule) => ({
    label: t(rule.key, { min: PASSWORD_MIN_LENGTH }),
    test: rule.test,
  }));
}

// Supabase caps passwords at 72 bytes (bcrypt).
const newPassword = (t: ValidationT) =>
  z
    .string()
    .min(PASSWORD_MIN_LENGTH, { error: t("passwordMin", { min: PASSWORD_MIN_LENGTH }) })
    .max(72, { error: t("passwordMax", { max: 72 }) })
    .regex(/\p{L}/u, { error: t("passwordLetter") })
    .regex(/\d/, { error: t("passwordDigit") });

export const fullNameSchema = (t: ValidationT) =>
  z
    .string()
    .trim()
    .min(2, { error: t("nameMin", { min: 2 }) })
    .max(120, { error: t("nameMax", { max: 120 }) });

export const loginSchema = (t: ValidationT) =>
  z.object({
    email: email(t),
    password: z.string().min(1, { error: t("passwordRequired") }),
  });

export const registerSchema = (t: ValidationT) =>
  z
    .object({
      fullName: fullNameSchema(t),
      email: email(t),
      password: newPassword(t),
      confirmPassword: z.string(),
    })
    .refine((v) => v.password === v.confirmPassword, {
      error: t("passwordMismatch"),
      path: ["confirmPassword"],
    });

export const forgotPasswordSchema = (t: ValidationT) => z.object({ email: email(t) });

export const resetPasswordSchema = (t: ValidationT) =>
  z
    .object({ password: newPassword(t), confirmPassword: z.string() })
    .refine((v) => v.password === v.confirmPassword, {
      error: t("passwordMismatch"),
      path: ["confirmPassword"],
    });
