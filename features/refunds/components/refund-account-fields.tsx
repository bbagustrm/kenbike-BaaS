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
  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-bank`}>Bank / e-wallet</FieldLabel>
        <Input
          id={`${id}-bank`}
          name="bankName"
          required
          maxLength={50}
          placeholder="mis. BCA, Mandiri, DANA"
          defaultValue={initial?.bankName}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-number`}>Nomor rekening</FieldLabel>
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
        <FieldLabel htmlFor={`${id}-holder`}>Nama pemilik rekening</FieldLabel>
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
