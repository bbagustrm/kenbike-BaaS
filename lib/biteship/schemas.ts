import { z } from "zod";

/** Biteship area picked via autocomplete (district, city, province, postal code). */
const areaSchema = z.object(
  {
    id: z.string().trim().min(1).max(100),
    label: z.string().trim().max(300),
    district: z.string().trim().max(120),
    city: z.string().trim().min(1).max(120),
    province: z.string().trim().min(1).max(120),
    postalCode: z.string().regex(/^[0-9]{5}$/),
  },
  { error: "Pilih kecamatan / kota dari daftar" },
);

/** Area as a form field: empty until the user picks one from the autocomplete. */
export const requiredAreaSchema = areaSchema.nullable().refine((v) => v !== null, {
  error: "Pilih kecamatan / kota dari daftar",
});

/** Street address line sent to Biteship as a shipping origin or destination. */
export const addressLineSchema = z
  .string()
  .trim()
  .min(5, { error: "Alamat minimal 5 karakter" })
  .max(500, { error: "Alamat maksimal 500 karakter" });
