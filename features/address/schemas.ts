import { z } from "zod";

import { addressLineSchema, requiredAreaSchema } from "@/lib/biteship/schemas";
import { requiredPhoneSchema } from "@/lib/phone";
import { optionalText } from "@/lib/validation";

export const addressFormSchema = z.object({
  label: optionalText(50, "Label"),
  recipientName: z
    .string()
    .trim()
    .min(1, { error: "Nama penerima wajib diisi" })
    .max(120, { error: "Nama penerima maksimal 120 karakter" }),
  phone: requiredPhoneSchema,
  addressLine: addressLineSchema,
  area: requiredAreaSchema,
  note: optionalText(200, "Catatan"),
  isDefault: z.boolean(),
});

export type AddressFormInput = z.input<typeof addressFormSchema>;
export type AddressFormValues = z.output<typeof addressFormSchema>;
