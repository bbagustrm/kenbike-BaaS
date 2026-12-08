"use client";

import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { PasswordField } from "@/components/shared/password-field";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { initialActionState } from "@/lib/action-state";

import { updatePassword } from "../actions";
import { PASSWORD_RULES } from "../schemas";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initialActionState);

  return (
    <form action={action} noValidate>
      <FieldGroup>
        <FormAlert state={state} />
        <PasswordField
          name="password"
          label="Password baru"
          autoComplete="new-password"
          required
          rules={PASSWORD_RULES}
          errors={state.fieldErrors?.password}
        />
        <PasswordField
          name="confirmPassword"
          label="Ulangi password baru"
          autoComplete="new-password"
          required
          errors={state.fieldErrors?.confirmPassword}
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Spinner />}
          Simpan password
        </Button>
      </FieldGroup>
    </form>
  );
}
