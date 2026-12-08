"use server";

import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import type { ActionState } from "@/lib/action-state";
import { safeNextPath } from "@/lib/auth/redirect";
import { publicEnv } from "@/lib/env/public";
import { createClient } from "@/lib/supabase/server";
import { formDataToObject, validationError, withoutSecrets } from "@/lib/validation";

import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "./schemas";

/**
 * URL callback auth di domain tempat pengguna MEMULAI alur, bukan selalu
 * NEXT_PUBLIC_SITE_URL: PKCE menyimpan code verifier di cookie domain itu, jadi
 * callback ke domain lain (alias Vercel lain, URL preview) gagal menukar code.
 * Header Origin aman dipakai: Next menolak Server Action yang Origin-nya tidak
 * sama dengan Host. Domain ini tetap harus ada di Redirect URLs Supabase.
 */
async function callbackUrl(nextPath: string) {
  const origin = (await headers()).get("origin") ?? publicEnv.NEXT_PUBLIC_SITE_URL;
  return new URL(`/auth/callback?next=${encodeURIComponent(nextPath)}`, origin).toString();
}

/** Friendly message that doesn't reveal whether the email is registered. */
function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Email atau password salah.";
    case "email_not_confirmed":
      return "Email belum diverifikasi. Cek kotak masuk kamu untuk tautan verifikasi.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.";
    case "weak_password":
      return "Password terlalu lemah. Gunakan kombinasi huruf dan angka.";
    case "same_password":
      return "Password baru tidak boleh sama dengan password lama.";
    default:
      return "Terjadi kesalahan. Silakan coba lagi.";
  }
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = formDataToObject(formData);
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { status: "error", message: authErrorMessage(error), values: withoutSecrets(values) };
  }

  redirect(safeNextPath(formData.get("next")));
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = formDataToObject(formData);
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: await callbackUrl(safeNextPath(formData.get("next"))),
    },
  });
  if (error) {
    return { status: "error", message: authErrorMessage(error), values: withoutSecrets(values) };
  }
  // An existing email gets a fake success with no identities (and no email is sent).
  // We reveal it on purpose so the user knows to sign in instead (incl. via Google).
  if (data.user?.identities?.length === 0) {
    return {
      status: "error",
      message:
        'Email ini sudah terdaftar. Silakan masuk, atau pakai "Lanjutkan dengan Google" bila dulu mendaftar lewat Google.',
      fieldErrors: { email: ["Email sudah terdaftar."] },
      values: withoutSecrets(values),
    };
  }

  return {
    status: "success",
    message: `Kami sudah mengirim tautan verifikasi ke ${parsed.data.email}. Buka tautan itu untuk mengaktifkan akun.`,
  };
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(safeNextPath(formData.get("next"))) },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = formDataToObject(formData);
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: await callbackUrl("/reset-password"),
  });
  if (error?.code === "over_email_send_rate_limit") {
    return { status: "error", message: authErrorMessage(error) };
  }

  // Always succeed so we don't reveal whether the email is registered.
  return {
    status: "success",
    message: `Jika ${parsed.data.email} terdaftar, tautan untuk mengatur ulang password sudah dikirim.`,
  };
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { status: "error", message: "Sesi reset password sudah habis. Minta tautan baru." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: authErrorMessage(error) };

  redirect("/account?password=updated");
}
