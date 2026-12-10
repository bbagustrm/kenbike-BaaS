import { z } from "zod";

import type { ValidationT } from "./validation";

/** Format accepted by the DB CHECK (profiles.phone, addresses.phone). */
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;

/** Strips spaces and punctuation: "0812-3456 7890" → "081234567890". */
const normalized = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s().-]/g, ""));

/** Optional phone number: empty = null. */
export const phoneSchema = (t: ValidationT) =>
  normalized
    .refine((v) => v === "" || PHONE_PATTERN.test(v), { error: t("phoneInvalid") })
    .transform((v) => (v === "" ? null : v));

/** Required phone number (e.g. parcel recipient). */
export const requiredPhoneSchema = (t: ValidationT) =>
  normalized
    .refine((v) => v !== "", { error: t("phoneRequired") })
    .refine((v) => v === "" || PHONE_PATTERN.test(v), { error: t("phoneInvalid") });
