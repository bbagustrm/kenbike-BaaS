"use client";

import { MessageSquarePlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

import { startConversation } from "../actions";
import { MAX_MESSAGE_LENGTH } from "../schemas";

/** Buyer: start a general chat (e.g. stock/size questions); redirects to it on success. */
export function NewConversationDialog({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const t = useTranslations("Chat");
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <DialogTrigger render={<Button />}>
        <MessageSquarePlusIcon />
        {t("newMessage")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            startTransition(async () => {
              // Success redirects on the server; only errors come back here.
              const result = await startConversation({
                subject: String(data.get("subject") ?? ""),
                body: String(data.get("body") ?? ""),
              });
              if (result?.status === "error") toast.error(result.message);
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("newTitle")}</DialogTitle>
            <DialogDescription>{t("newDescription")}</DialogDescription>
          </DialogHeader>
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor={`${id}-subject`}>{t("subject")}</FieldLabel>
              <Input
                id={`${id}-subject`}
                name="subject"
                required
                minLength={3}
                maxLength={120}
                placeholder={t("subjectPlaceholder")}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-body`}>{t("body")}</FieldLabel>
              <Textarea
                id={`${id}-body`}
                name="body"
                required
                rows={4}
                maxLength={MAX_MESSAGE_LENGTH}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              {t("send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
