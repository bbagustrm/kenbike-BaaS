"use client";

import { XCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/lib/action-state";

import { CANCEL_REASONS, type CancelReason, type RefundAccount } from "../schemas";
import { RefundAccountFields } from "./refund-account-fields";

const OTHER = "__other";

type Choice = CancelReason | typeof OTHER;

const CHOICES: Choice[] = [...(Object.keys(CANCEL_REASONS) as CancelReason[]), OTHER];

type CancelOrderDialogProps = {
  orderId: string;
  total: string;
  /** Admins may skip restocking (damaged goods). */
  admin?: boolean;
  action: (
    orderId: string,
    input: { reason: string; restock: boolean; account?: RefundAccount },
  ) => Promise<ActionState>;
  size?: "sm" | "default";
};

/** Cancel a paid order for a full refund. Used by admins and buyers. */
export function CancelOrderDialog({
  orderId,
  total,
  admin = false,
  action,
  size = "default",
}: CancelOrderDialogProps) {
  const t = useTranslations("Refunds");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>("changeProduct");
  const [other, setOther] = useState("");
  const [restock, setRestock] = useState(true);
  const [pending, startTransition] = useTransition();

  // Presets are sent in Indonesian (the stored language) whatever the UI language.
  const reason = choice === OTHER ? other.trim() : CANCEL_REASONS[choice];

  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    // Buyers must enter refund bank details; admins don't (the buyer adds them or via chat).
    const account = admin
      ? undefined
      : {
          bankName: String(data.get("bankName") ?? ""),
          accountNumber: String(data.get("accountNumber") ?? ""),
          accountHolder: String(data.get("accountHolder") ?? ""),
        };
    startTransition(async () => {
      const result = await action(orderId, { reason, restock, account });
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setOpen(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant="outline" size={size} className="text-destructive" />}>
        <XCircleIcon />
        {admin ? t("cancelAdmin") : t("cancel")}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <form
          key={String(open)}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit(event.currentTarget);
          }}
        >
          <DialogHeader>
            <DialogTitle>{admin ? t("cancelTitleAdmin") : t("cancelTitle")}</DialogTitle>
            <DialogDescription>
              {admin ? t("cancelDescriptionAdmin", { total }) : t("cancelDescription", { total })}
            </DialogDescription>
          </DialogHeader>

          <Field>
            <FieldLabel id={`${id}-reason`}>{t("reason")}</FieldLabel>
            <RadioGroup
              aria-labelledby={`${id}-reason`}
              value={choice}
              onValueChange={(value) => setChoice(value as Choice)}
              className="gap-2"
            >
              {CHOICES.map((value) => (
                <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={value} />
                  {value === OTHER ? t("otherReason") : t(`reasons.${value}`)}
                </label>
              ))}
            </RadioGroup>
            {choice === OTHER && (
              <Textarea
                aria-label={t("otherReasonLabel")}
                value={other}
                onChange={(e) => setOther(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder={t("otherReasonPlaceholder")}
                autoFocus
              />
            )}
          </Field>

          {!admin && (
            <FieldGroup className="gap-3">
              <p className="text-sm font-medium">{t("account")}</p>
              <RefundAccountFields id={id} holderHint={t("holderHint")} />
            </FieldGroup>
          )}

          {admin && (
            <Field orientation="horizontal">
              <Checkbox
                id={`${id}-restock`}
                checked={restock}
                onCheckedChange={(checked) => setRestock(checked === true)}
              />
              <div>
                <FieldLabel htmlFor={`${id}-restock`}>{t("restock")}</FieldLabel>
                <FieldDescription>{t("restockDescription")}</FieldDescription>
              </div>
            </Field>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              {t("back")}
            </Button>
            <Button type="submit" variant="destructive" disabled={pending || reason.length < 3}>
              {pending && <Spinner />}
              {admin ? t("cancelAdmin") : t("cancel")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
