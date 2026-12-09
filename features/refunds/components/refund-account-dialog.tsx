"use client";

import { LandmarkIcon } from "lucide-react";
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
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

import { saveRefundAccount } from "../actions";
import type { RefundAccount } from "../schemas";
import { RefundAccountFields } from "./refund-account-fields";

/** Add or edit refund bank details (the order's buyer or an admin). */
export function RefundAccountDialog({
  orderId,
  initial,
}: {
  orderId: string;
  initial: RefundAccount | null;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant={initial ? "outline" : "default"} size="sm" />}>
        <LandmarkIcon />
        {initial ? "Ubah rekening" : "Isi data rekening"}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <form
          key={String(open)}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            startTransition(async () => {
              const result = await saveRefundAccount(orderId, {
                bankName: String(data.get("bankName") ?? ""),
                accountNumber: String(data.get("accountNumber") ?? ""),
                accountHolder: String(data.get("accountHolder") ?? ""),
              });
              if (result.status === "error") {
                toast.error(result.message);
                return;
              }
              toast.success(result.message);
              setOpen(false);
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>Rekening tujuan refund</DialogTitle>
            <DialogDescription>
              Dana dikembalikan penuh lewat transfer ke rekening ini. Pastikan nama pemilik sesuai.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="gap-3">
            <RefundAccountFields id={id} initial={initial} />
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
