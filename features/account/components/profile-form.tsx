"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { initialActionState } from "@/lib/action-state";

import { updateProfile } from "../actions";

type ProfileFormProps = {
  email: string | null;
  fullName: string | null;
};

export function ProfileForm({ email, fullName }: ProfileFormProps) {
  const t = useTranslations("Account");
  const [state, action, pending] = useActionState(updateProfile, initialActionState);

  return (
    <form action={action} noValidate className="max-w-md">
      <FieldGroup>
        <FormAlert state={state} />
        <FormField
          name="email"
          label={t("email")}
          type="email"
          value={email ?? ""}
          readOnly
          disabled
        />
        <FormField
          name="fullName"
          label={t("fullName")}
          autoComplete="name"
          required
          defaultValue={state.values?.fullName ?? fullName ?? ""}
          errors={state.fieldErrors?.fullName}
        />
        <div>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {t("save")}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
