"use server";

import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";

import { getPathname, redirect } from "@/i18n/navigation";
import type { ActionState } from "@/lib/action-state";
import { ACCOUNT_LANGUAGE_KEY } from "@/lib/auth/language";
import { safeNextPath } from "@/lib/auth/redirect";
import { publicEnv } from "@/lib/env/public";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { getValidationT, serverError, validationError } from "@/lib/server-error";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { formDataToObject, withoutSecrets } from "@/lib/validation";

import { saveAccountLanguage } from "./language";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "./schemas";

/**
 * Auth callback URL on the domain where the user STARTED the flow, not always
 * NEXT_PUBLIC_SITE_URL: PKCE keeps the code verifier in that domain's cookie, so a
 * callback on another domain (other Vercel alias, preview URL) can't exchange the code.
 * Origin is safe here: Next rejects Server Actions whose Origin doesn't match Host.
 * The domain must still be in Supabase's Redirect URLs.
 * The callback route has no language of its own, so `next` is sent localized.
 */
async function callbackUrl(nextPath: string) {
  const origin = (await headers()).get("origin") ?? publicEnv.NEXT_PUBLIC_SITE_URL;
  const next = getPathname({ href: nextPath, locale: await getLocale() });
  return new URL(`/auth/callback?next=${encodeURIComponent(next)}`, origin).toString();
}

/** Client IP for rate limiting anonymous actions (Vercel sets x-forwarded-for). */
async function clientIp() {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

/** Friendly message for Supabase auth errors. */
async function authErrorMessage(error: AuthError): Promise<string> {
  const t = await getTranslations("Auth.errors");
  switch (error.code) {
    case "invalid_credentials":
      return t("invalidCredentials");
    case "email_not_confirmed":
      return t("emailNotConfirmed");
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return t("rateLimited");
    case "weak_password":
      return t("weakPassword");
    case "same_password":
      return t("samePassword");
    default:
      return serverError("generic");
  }
}

/** First validation issue (already in the reader's language), for toasts without fields. */
async function firstIssue(error: { issues: { message: string }[] }): Promise<string> {
  return error.issues[0]?.message ?? serverError("checkForm");
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = formDataToObject(formData);
  const parsed = loginSchema(await getValidationT()).safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      status: "error",
      message: await authErrorMessage(error),
      values: withoutSecrets(values),
    };
  }

  const locale = await getLocale();
  // Emails follow the language last used on the site; after() keeps it off the redirect.
  after(() => saveAccountLanguage(data.user.id, locale, data.user.user_metadata));
  redirect({ href: safeNextPath(formData.get("next")), locale });
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = formDataToObject(formData);
  const parsed = registerSchema(await getValidationT()).safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Read by the confirmation email template ({{ .Data.language }}) and our own emails.
      data: { full_name: parsed.data.fullName, [ACCOUNT_LANGUAGE_KEY]: await getLocale() },
      emailRedirectTo: await callbackUrl(safeNextPath(formData.get("next"))),
    },
  });
  if (error) {
    return {
      status: "error",
      message: await authErrorMessage(error),
      values: withoutSecrets(values),
    };
  }
  // An existing email gets a fake success with no identities (and no email is sent).
  // We reveal it on purpose so the user knows to sign in instead (incl. via Google).
  const t = await getTranslations("Auth");
  if (data.user?.identities?.length === 0) {
    return {
      status: "error",
      message: t("errors.emailTaken"),
      fieldErrors: { email: [t("errors.emailTakenField")] },
      values: withoutSecrets(values),
    };
  }

  return {
    status: "success",
    message: t("notices.verificationSent", { email: parsed.data.email }),
    values: { email: parsed.data.email },
  };
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(safeNextPath(formData.get("next"))) },
  });
  if (error || !data.url) redirect({ href: "/login?error=oauth", locale: await getLocale() });
  // External Google URL: left as is (no locale prefix).
  redirect({ href: data.url, locale: await getLocale() });
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect({ href: "/", locale: await getLocale() });
}

export async function requestPasswordReset(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = formDataToObject(formData);
  const parsed = forgotPasswordSchema(await getValidationT()).safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const result = await sendPasswordReset(parsed.data.email);
  return result.status === "error" ? { ...result, values } : result;
}

/** Sends (or resends) the password reset email to a registered address. */
async function sendPasswordReset(email: string): Promise<ActionState> {
  // The registered check reveals whether an account exists, so limit it per IP.
  if (!(await rateLimit("authEmail", await clientIp()))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const { data: registered, error: rpcError } = await createAdminClient().rpc("email_registered", {
    p_email: email,
  });
  if (rpcError) {
    log("error", "auth.email_registered_failed", { message: rpcError.message });
    return { status: "error", message: await serverError("generic") };
  }
  const t = await getTranslations("Auth");
  if (!registered) {
    return {
      status: "error",
      message: t("errors.emailNotRegistered"),
      fieldErrors: { email: [t("errors.emailNotRegisteredField")] },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await callbackUrl("/reset-password"),
  });
  if (error) return { status: "error", message: await authErrorMessage(error) };

  return {
    status: "success",
    message: t("notices.resetSent", { email }),
    values: { email },
  };
}

/** "Resend" on the forgot-password success screen. */
export async function resendPasswordReset(email: string): Promise<ActionState> {
  const parsed = forgotPasswordSchema(await getValidationT()).safeParse({ email });
  if (!parsed.success) return { status: "error", message: await firstIssue(parsed.error) };
  return sendPasswordReset(parsed.data.email);
}

/** "Resend" on the sign-up success screen. */
export async function resendSignupEmail(email: string, next?: string): Promise<ActionState> {
  const parsed = forgotPasswordSchema(await getValidationT()).safeParse({ email });
  if (!parsed.success) return { status: "error", message: await firstIssue(parsed.error) };
  if (!(await rateLimit("authEmail", await clientIp()))) {
    return { status: "error", message: await serverError("rateLimited") };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: await callbackUrl(safeNextPath(next ?? null)) },
  });
  if (error) return { status: "error", message: await authErrorMessage(error) };

  const t = await getTranslations("Auth.notices");
  return { status: "success", message: t("verificationResent", { email: parsed.data.email }) };
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema(await getValidationT()).safeParse(formDataToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    const t = await getTranslations("Auth.errors");
    return { status: "error", message: t("resetExpired") };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: await authErrorMessage(error) };

  redirect({ href: "/account?password=updated", locale: await getLocale() });
}
