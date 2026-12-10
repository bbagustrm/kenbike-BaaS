"use client";

import { FileTextIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import { useDownload } from "../download";

/** Invoice PDF download button. `admin` uses the admin endpoint (any order). */
export function InvoiceButton({
  orderNumber,
  admin = false,
  size = "default",
}: {
  orderNumber: string;
  admin?: boolean;
  size?: "default" | "sm";
}) {
  const t = useTranslations("Orders");
  const locale = useLocale();
  const { pending, download } = useDownload();
  const base = admin ? "/api/admin/orders" : "/api/orders";
  return (
    <Button
      variant="outline"
      size={size}
      disabled={pending}
      onClick={() =>
        download(
          `${base}/${encodeURIComponent(orderNumber)}/invoice?locale=${locale}`,
          `Invoice-${orderNumber}.pdf`,
        )
      }
    >
      {pending ? <Spinner /> : <FileTextIcon />}
      {t("downloadInvoice")}
    </Button>
  );
}
