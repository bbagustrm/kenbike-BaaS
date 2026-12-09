import { useTranslations } from "next-intl";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { RefundAccount } from "../schemas";

/** Bank or e-wallet inputs for a refund transfer; names match the refund account schema. */
export function RefundAccountFields({
  id,
  initial,
  holderHint,
}: {
  id: string;
  initial?: RefundAccount | null;
  holderHint?: string;
}) {
  const t = useTranslations("Refunds");
  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-bank`}>{t("bank")}</FieldLabel>
        <Input
          id={`${id}-bank`}
          name="bankName"
          required
          maxLength={50}
          placeholder={t("bankPlaceholder")}
          defaultValue={initial?.bankName}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-number`}>{t("accountNumber")}</FieldLabel>
        <Input
          id={`${id}-number`}
          name="accountNumber"
          required
          inputMode="numeric"
          maxLength={40}
          defaultValue={initial?.accountNumber}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-holder`}>{t("accountHolder")}</FieldLabel>
        <Input
          id={`${id}-holder`}
          name="accountHolder"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={initial?.accountHolder}
        />
        {holderHint && <FieldDescription>{holderHint}</FieldDescription>}
      </Field>
    </>
  );
}
