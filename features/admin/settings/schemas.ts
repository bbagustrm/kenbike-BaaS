import { z } from "zod";

import { addressLineSchema, requiredAreaSchema } from "@/lib/biteship/schemas";
import { requiredPhoneSchema } from "@/lib/phone";
import { optionalText, type ValidationT } from "@/lib/validation";

/** Store address = shipping origin for rate checks and Biteship orders. */
export const storeSettingsSchema = (t: ValidationT) =>
  z.object({
    storeName: z
      .string()
      .trim()
      .min(1, { error: t("storeNameRequired") })
      .max(100, { error: t("maxChars", { max: 100 }) }),
    contactName: z
      .string()
      .trim()
      .min(1, { error: t("contactNameRequired") })
      .max(120, { error: t("maxChars", { max: 120 }) }),
    phone: requiredPhoneSchema(t),
    /** Public contact email (Contact and legal pages). */
    email: z
      .union([z.email({ error: t("emailInvalid") }), z.literal("")])
      .nullish()
      .transform((v) => v || null),
    addressLine: addressLineSchema(t),
    area: requiredAreaSchema(t),
    note: optionalText(200, t("noteMax", { max: 200 })),
  });

type StoreSettingsSchema = ReturnType<typeof storeSettingsSchema>;
export type StoreSettingsInput = z.input<StoreSettingsSchema>;
export type StoreSettingsValues = z.output<StoreSettingsSchema>;
