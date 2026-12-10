"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { PasswordField } from "@/components/shared/password-field";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { initialActionState } from "@/lib/action-state";

import { updatePassword } from "../actions";
import { passwordRules } from "../schemas";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initialActionState);
  const t = useTranslations("Auth.reset");
  const tv = useTranslations("Validation");

  return (
    <form action={action} noValidate>
      <FieldGroup>
        <FormAlert state={state} />
        <PasswordField
          name="password"
          label={t("newPassword")}
          autoComplete="new-password"
          required
          rules={passwordRules(tv)}
          errors={state.fieldErrors?.password}
        />
        <PasswordField
          name="confirmPassword"
          label={t("confirmPassword")}
          autoComplete="new-password"
          required
          errors={state.fieldErrors?.confirmPassword}
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Spinner />}
          {t("submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}
