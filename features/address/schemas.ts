import { z } from "zod";

import { addressLineSchema, requiredAreaSchema } from "@/lib/biteship/schemas";
import { requiredPhoneSchema } from "@/lib/phone";
import { optionalText, type ValidationT } from "@/lib/validation";

export const addressFormSchema = (t: ValidationT) =>
  z.object({
    label: optionalText(50, t("labelMax", { max: 50 })),
    recipientName: z
      .string()
      .trim()
      .min(1, { error: t("recipientRequired") })
      .max(120, { error: t("recipientMax", { max: 120 }) }),
    phone: requiredPhoneSchema(t),
    addressLine: addressLineSchema(t),
    area: requiredAreaSchema(t),
    note: optionalText(200, t("noteMax", { max: 200 })),
    isDefault: z.boolean(),
  });

type AddressFormSchema = ReturnType<typeof addressFormSchema>;
export type AddressFormInput = z.input<AddressFormSchema>;
export type AddressFormValues = z.output<AddressFormSchema>;
