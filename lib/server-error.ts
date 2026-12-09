import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { ActionState } from "./action-state";
import { withoutSecrets } from "./validation";

type ServerErrorKey = Exclude<keyof Messages["ServerError"], "db">;

/** Messages shared by Server Actions, in the language of the page that called them. */
export async function serverError(key: ServerErrorKey): Promise<string> {
  const t = await getTranslations("ServerError");
  return t(key);
}

/** Validation translator, for building schemas inside Server Actions. */
export function getValidationT() {
  return getTranslations("Validation");
}

export async function validationError(
  error: z.ZodError,
  values?: Record<string, string>,
): Promise<ActionState> {
  return {
    status: "error",
    message: await serverError("checkForm"),
    fieldErrors: z.flattenError(error).fieldErrors as ActionState["fieldErrors"],
    values: values && withoutSecrets(values),
  };
}
