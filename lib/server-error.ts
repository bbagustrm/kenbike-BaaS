import type { Messages } from "next-intl";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { ActionState } from "./action-state";
import { withoutSecrets } from "./validation";

type Section = Messages["ServerError"];

/** "generic", "db.order_not_found", "shipping.timeout"… */
type ServerErrorKey = {
  [K in keyof Section & string]: Section[K] extends string
    ? K
    : `${K}.${keyof Section[K] & string}`;
}[keyof Section & string];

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
