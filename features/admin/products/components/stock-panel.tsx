"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { adjustStock } from "../actions";
import { LOW_STOCK_THRESHOLD } from "../constants";
import type { AdminVariantStock } from "../queries";

export function StockPanel({ stock }: { stock: AdminVariantStock[] }) {
  const t = useTranslations("Admin.products");
  const tAdmin = useTranslations("Admin");
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("variants.variant")}</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead className="text-right">{t("variants.physical")}</TableHead>
              <TableHead className="text-right">{t("variants.reserved")}</TableHead>
              <TableHead className="text-right">{t("variants.available")}</TableHead>
              <TableHead className="w-28">
                <span className="sr-only">{tAdmin("actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stock.map((row) => (
              <TableRow key={row.variantId} className={row.isActive ? undefined : "opacity-60"}>
                <TableCell className="font-medium">
                  {row.label}
                  {!row.isActive && (
                    <Badge variant="outline" className="ml-2">
                      {tAdmin("inactive")}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs">{row.sku}</TableCell>
                <TableCell className="text-right tabular-nums">{row.quantity}</TableCell>
                <TableCell className="text-right tabular-nums">{row.reserved}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.available}
                  {row.isActive && row.available <= LOW_STOCK_THRESHOLD && (
                    <Badge variant="destructive" className="ml-2">
                      {row.available === 0 ? t("soldOut") : t("lowStock")}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <AdjustStockDialog row={row} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        {t.rich("variants.panelHint", { b: (chunks) => <strong>{chunks}</strong> })}
      </p>
    </div>
  );
}

function AdjustStockDialog({ row }: { row: AdminVariantStock }) {
  const t = useTranslations("Admin.products.adjust");
  const tAdmin = useTranslations("Admin");
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, startTransition] = useTransition();

  const reset = () => {
    setMode("add");
    setAmount("");
    setReason("");
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number.parseInt(amount, 10);
    if (!Number.isFinite(n) || n <= 0) {
      setErrors({ delta: [t("amountInvalid")] });
      return;
    }
    startTransition(async () => {
      const result = await adjustStock({
        variantId: row.variantId,
        delta: mode === "add" ? n : -n,
        reason,
      });
      if (result.status === "error") {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setOpen(false);
      reset();
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>{t("button")}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description", { label: row.label, sku: row.sku, quantity: row.quantity })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate>
          <FieldGroup>
            <ToggleGroup
              value={[mode]}
              onValueChange={(v) => v[0] && setMode(v[0] as "add" | "remove")}
              variant="outline"
              aria-label={t("type")}
            >
              <ToggleGroupItem value="add">{t("add")}</ToggleGroupItem>
              <ToggleGroupItem value="remove">{t("remove")}</ToggleGroupItem>
            </ToggleGroup>
            <Field data-invalid={errors.delta ? true : undefined}>
              <FieldLabel htmlFor={`amount-${row.variantId}`}>{t("amount")}</FieldLabel>
              <Input
                id={`amount-${row.variantId}`}
                type="number"
                min={1}
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={errors.delta ? true : undefined}
              />
              <FieldError>{errors.delta?.[0]}</FieldError>
            </Field>
            <Field data-invalid={errors.reason ? true : undefined}>
              <FieldLabel htmlFor={`reason-${row.variantId}`}>{t("reason")}</FieldLabel>
              <Input
                id={`reason-${row.variantId}`}
                placeholder={t("reasonPlaceholder")}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                aria-invalid={errors.reason ? true : undefined}
              />
              <FieldError>{errors.reason?.[0]}</FieldError>
            </Field>
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner />}
                {tAdmin("save")}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
