"use client";

import { MailCheckIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { PasswordField } from "@/components/shared/password-field";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldSeparator } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Link } from "@/i18n/navigation";
import { initialActionState } from "@/lib/action-state";

import { resendSignupEmail, signUp } from "../actions";
import { passwordRules } from "../schemas";
import { GoogleButton } from "./google-button";
import { ResendEmailButton } from "./resend-email-button";

export function RegisterForm() {
  const next = useSearchParams().get("next") ?? undefined;
  const [state, action, pending] = useActionState(signUp, initialActionState);
  const tv = useTranslations("Validation");

  if (state.status === "success") {
    return (
      <div className="space-y-4 text-center">
        <MailCheckIcon className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Cek email kamu</h2>
        <p className="text-sm text-muted-foreground">{state.message}</p>
        <p className="text-xs text-muted-foreground">
          Tidak menerima email? Periksa folder spam, atau kirim ulang setelah 1 menit.
        </p>
        <ResendEmailButton onResend={() => resendSignupEmail(state.values?.email ?? "", next)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <GoogleButton next={next} />
      <FieldSeparator className="my-0">atau dengan email</FieldSeparator>

      <form action={action} noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <FieldGroup>
          <FormAlert state={state} />
          <FormField
            name="fullName"
            label="Nama lengkap"
            autoComplete="name"
            required
            defaultValue={state.values?.fullName}
            errors={state.fieldErrors?.fullName}
          />
          <FormField
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            errors={state.fieldErrors?.email}
          />
          <PasswordField
            name="password"
            label="Password"
            autoComplete="new-password"
            required
            rules={passwordRules(tv)}
            errors={state.fieldErrors?.password}
          />
          <PasswordField
            name="confirmPassword"
            label="Ulangi password"
            autoComplete="new-password"
            required
            errors={state.fieldErrors?.confirmPassword}
          />
          <Button type="submit" className="w-full" disabled={pending}>
            {pending && <Spinner />}
            Daftar
          </Button>
        </FieldGroup>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </div>
  );
}
