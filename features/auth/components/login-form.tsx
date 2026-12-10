"use client";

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

import { signIn } from "../actions";
import { GoogleButton } from "./google-button";

/** `?error=` values set by the auth callback and the Google action. */
const LINK_ERRORS = ["link", "oauth"] as const;

export function LoginForm() {
  const t = useTranslations("Auth");
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const error = searchParams.get("error");
  const linkError = LINK_ERRORS.find((key) => key === error);

  const [state, action, pending] = useActionState(signIn, initialActionState);
  const shown =
    state.status === "idle" && linkError
      ? { status: "error" as const, message: t(`login.errors.${linkError}`) }
      : state;

  return (
    <div className="flex flex-col gap-6">
      <GoogleButton next={next} />
      <FieldSeparator className="my-0">{t("orEmail")}</FieldSeparator>

      <form action={action} noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <FieldGroup>
          <FormAlert state={shown} />
          <FormField
            name="email"
            type="email"
            label={t("email")}
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            errors={state.fieldErrors?.email}
          />
          <div className="space-y-2">
            <PasswordField
              name="password"
              label={t("password")}
              autoComplete="current-password"
              required
              errors={state.fieldErrors?.password}
            />
            <Link
              href="/forgot-password"
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              {t("login.forgot")}
            </Link>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending && <Spinner />}
            {t("login.submit")}
          </Button>
        </FieldGroup>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {t("login.noAccount")}{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("login.register")}
        </Link>
      </p>
    </div>
  );
}
