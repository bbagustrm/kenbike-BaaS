"use client";

import { CheckIcon, CircleIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

type PasswordRule = { label: string; test: (value: string) => boolean };

type PasswordFieldProps = Omit<React.ComponentProps<typeof InputGroupInput>, "type"> & {
  name: string;
  label: string;
  errors?: string[];
  /** Live checklist under the field (new-password forms). */
  rules?: readonly PasswordRule[];
};

/** Password input with a show/hide toggle and an optional live rules checklist. */
export function PasswordField({
  name,
  label,
  errors,
  rules,
  id,
  onChange,
  ...inputProps
}: PasswordFieldProps) {
  const t = useTranslations("Common");
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const inputId = id ?? name;
  const error = errors?.[0];
  const rulesId = rules ? `${inputId}-rules` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id={inputId}
          name={name}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={[rulesId, errorId].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            setValue(e.target.value);
            onChange?.(e);
          }}
          {...inputProps}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={visible ? t("hidePassword") : t("showPassword")}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {rules && (
        <ul id={rulesId} className="space-y-1 text-sm">
          {rules.map((rule) => {
            const ok = rule.test(value);
            return (
              <li
                key={rule.label}
                className={cn(
                  "flex items-center gap-2",
                  ok ? "text-emerald-600 dark:text-emerald-500" : "text-muted-foreground",
                )}
              >
                {ok ? (
                  <CheckIcon className="size-3.5" aria-hidden="true" />
                ) : (
                  <CircleIcon className="size-3.5" aria-hidden="true" />
                )}
                {rule.label}
                <span className="sr-only">{ok ? "(terpenuhi)" : "(belum terpenuhi)"}</span>
              </li>
            );
          })}
        </ul>
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </Field>
  );
}
