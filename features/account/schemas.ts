import { z } from "zod";

import { fullNameSchema } from "@/features/auth/schemas";
import type { ValidationT } from "@/lib/validation";

export const profileSchema = (t: ValidationT) => z.object({ fullName: fullNameSchema(t) });
