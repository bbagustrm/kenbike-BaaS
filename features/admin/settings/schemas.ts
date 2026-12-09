import { z } from "zod";

import { addressLineSchema, requiredAreaSchema } from "@/lib/biteship/schemas";
import { requiredPhoneSchema } from "@/lib/phone";
import { optionalText } from "@/lib/validation";

/** Store address = shipping origin for rate checks and Biteship orders. */
export const storeSettingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(1, { error: "Nama toko wajib diisi" })
    .max(100, { error: "Maksimal 100 karakter" }),
  contactName: z
    .string()
    .trim()
    .min(1, { error: "Nama kontak wajib diisi" })
    .max(120, { error: "Maksimal 120 karakter" }),
  phone: requiredPhoneSchema,
  /** Public contact email (Contact and legal pages). */
  email: z
    .union([z.email({ error: "Email tidak valid" }), z.literal("")])
    .nullish()
    .transform((v) => v || null),
  addressLine: addressLineSchema,
  area: requiredAreaSchema,
  note: optionalText(200, "Catatan"),
});

export type StoreSettingsInput = z.input<typeof storeSettingsSchema>;
export type StoreSettingsValues = z.output<typeof storeSettingsSchema>;
