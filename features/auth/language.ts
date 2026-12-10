import "server-only";

import type { Locale } from "@/i18n/routing";
import { ACCOUNT_LANGUAGE_KEY } from "@/lib/auth/language";
import { errorMessage, log } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Remembers the language an account uses, so our emails and Supabase's follow it
 * (docs/I18N.md). Skips the write when `metadata`, fresh from Supabase, already has it.
 * Never throws: a failed write must not break sign-in.
 */
export async function saveAccountLanguage(
  userId: string,
  locale: Locale,
  metadata?: Record<string, unknown> | null,
): Promise<void> {
  if (metadata?.[ACCOUNT_LANGUAGE_KEY] === locale) return;
  try {
    const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
      user_metadata: { [ACCOUNT_LANGUAGE_KEY]: locale },
    });
    if (error) log("error", "auth.language_save_failed", { message: error.message });
  } catch (error) {
    log("error", "auth.language_save_failed", { message: errorMessage(error) });
  }
}
