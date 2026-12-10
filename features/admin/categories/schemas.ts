import { z } from "zod";

import { SLUG_PATTERN } from "@/lib/slug";
import type { ValidationT } from "@/lib/validation";

const optionalUuid = z
  .union([z.uuid(), z.literal("")])
  .optional()
  .transform((v) => v || undefined);

export const categorySchema = (t: ValidationT) =>
  z.object({
    id: optionalUuid,
    name: z
      .string()
      .trim()
      .min(1, { error: t("nameRequired") })
      .max(100, { error: t("maxChars", { max: 100 }) }),
    slug: z
      .string()
      .trim()
      .min(1, { error: t("slugRequired") })
      .max(100, { error: t("maxChars", { max: 100 }) })
      .regex(SLUG_PATTERN, { error: t("slugPattern") }),
    parentId: optionalUuid,
    sortOrder: z.coerce.number().int().min(0).max(9999).catch(0),
    // Switch field: "on" when checked, absent otherwise.
    showInNav: z
      .string()
      .optional()
      .transform((v) => v === "on"),
  });
