"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { saveAddress } from "../actions";
import { type AddressFormInput, type AddressFormValues, addressFormSchema } from "../schemas";
import type { Address } from "../types";
import { AreaPicker } from "./area-picker";

type AddressFormDialogProps = {
  address?: Address;
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
  /** Called after saving (e.g. to continue to checkout). */
  onSaved?: () => void;
};

export function AddressFormDialog({
  address,
  trigger,
  triggerLabel,
  onSaved,
}: AddressFormDialogProps) {
  const t = useTranslations("Address");
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{address ? t("edit") : t("add")}</DialogTitle>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>
        </DialogHeader>
        {/* Remounted on every open so the form state starts clean. */}
        {open && (
          <AddressForm
            address={address}
            onSaved={() => {
              setOpen(false);
              onSaved?.();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const invalid = (error: unknown) => (error ? true : undefined);

function AddressForm({ address, onSaved }: { address?: Address; onSaved: () => void }) {
  const [pending, startTransition] = useTransition();
  const t = useTranslations("Address");
  const tv = useTranslations("Validation");
  const schema = useMemo(() => addressFormSchema(tv), [tv]);
  const form = useForm<AddressFormInput, unknown, AddressFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      label: address?.label ?? "",
      recipientName: address?.recipientName ?? "",
      phone: address?.phone ?? "",
      addressLine: address?.addressLine ?? "",
      area: address?.area ?? null,
      note: address?.note ?? "",
      isDefault: address?.isDefault ?? false,
    },
    mode: "onTouched",
  });
  const { control, register, handleSubmit, formState } = form;
  const errors = formState.errors;

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await saveAddress(address?.id ?? null, values);
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      onSaved();
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={invalid(errors.recipientName)}>
            <FieldLabel htmlFor="recipientName">{t("recipientName")}</FieldLabel>
            <Input
              id="recipientName"
              autoComplete="name"
              aria-invalid={invalid(errors.recipientName)}
              {...register("recipientName")}
            />
            <FieldError>{errors.recipientName?.message}</FieldError>
          </Field>
          <Field data-invalid={invalid(errors.phone)}>
            <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="081234567890"
              aria-invalid={invalid(errors.phone)}
              {...register("phone")}
            />
            <FieldError>{errors.phone?.message}</FieldError>
          </Field>
        </div>

        <Field data-invalid={invalid(errors.area)}>
          <FieldLabel htmlFor="area">{t("area")}</FieldLabel>
          <Controller
            control={control}
            name="area"
            render={({ field }) => (
              <AreaPicker
                id="area"
                value={field.value ?? null}
                onChange={(area) => {
                  field.onChange(area);
                  field.onBlur();
                }}
                invalid={Boolean(errors.area)}
              />
            )}
          />
          <FieldError>{errors.area?.message}</FieldError>
        </Field>

        <Field data-invalid={invalid(errors.addressLine)}>
          <FieldLabel htmlFor="addressLine">{t("addressLine")}</FieldLabel>
          <Textarea
            id="addressLine"
            rows={3}
            autoComplete="street-address"
            placeholder={t("addressLinePlaceholder")}
            aria-invalid={invalid(errors.addressLine)}
            {...register("addressLine")}
          />
          <FieldError>{errors.addressLine?.message}</FieldError>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={invalid(errors.label)}>
            <FieldLabel htmlFor="label">{t("label")}</FieldLabel>
            <Input
              id="label"
              placeholder={t("labelPlaceholder")}
              aria-invalid={invalid(errors.label)}
              {...register("label")}
            />
            <FieldError>{errors.label?.message}</FieldError>
          </Field>
          <Field data-invalid={invalid(errors.note)}>
            <FieldLabel htmlFor="note">{t("courierNote")}</FieldLabel>
            <Input
              id="note"
              placeholder={t("courierNotePlaceholder")}
              aria-invalid={invalid(errors.note)}
              {...register("note")}
            />
            <FieldError>{errors.note?.message}</FieldError>
          </Field>
        </div>

        {!address?.isDefault && (
          <Field orientation="horizontal">
            <Controller
              control={control}
              name="isDefault"
              render={({ field }) => (
                <Switch id="isDefault" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
            <div>
              <FieldLabel htmlFor="isDefault">{t("setPrimary")}</FieldLabel>
              <FieldDescription>{t("setPrimaryDescription")}</FieldDescription>
            </div>
          </Field>
        )}

        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {t("submit")}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}
