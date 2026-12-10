import { z } from "zod";

import type { ValidationT } from "@/lib/validation";

/** Biteship area picked via autocomplete (district, city, province, postal code). */
const areaFields = {
  id: z.string().trim().min(1).max(100),
  label: z.string().trim().max(300),
  district: z.string().trim().max(120),
  city: z.string().trim().min(1).max(120),
  province: z.string().trim().min(1).max(120),
  postalCode: z.string().regex(/^[0-9]{5}$/),
};

/** Area as a form field: empty until the user picks one from the autocomplete. */
export const requiredAreaSchema = (t: ValidationT) =>
  z
    .object(areaFields, { error: t("areaRequired") })
    .nullable()
    .refine((v) => v !== null, { error: t("areaRequired") });

/** Street address line sent to Biteship as a shipping origin or destination. */
export const addressLineSchema = (t: ValidationT) =>
  z
    .string()
    .trim()
    .min(5, { error: t("addressMin", { min: 5 }) })
    .max(500, { error: t("addressMax", { max: 500 }) });
