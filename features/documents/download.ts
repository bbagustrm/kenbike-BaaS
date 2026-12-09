"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

// The document route handlers can't see the page locale, so errors are worded here by status.
const ERROR_KEYS: Record<number, "signIn" | "notFound" | "rateLimited"> = {
  401: "signIn",
  404: "notFound",
  429: "rateLimited",
};

/** Downloads the PDF via fetch so errors (429, 404, 500) show as toasts, not a downloaded JSON file. */
export function useDownload() {
  const t = useTranslations("Orders.download");
  const [pending, setPending] = useState(false);

  async function download(url: string, fallbackName: string) {
    setPending(true);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        toast.error(t(ERROR_KEYS[res.status] ?? "failed"));
        return;
      }
      const name =
        /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ??
        fallbackName;
      const href = URL.createObjectURL(await res.blob());
      const link = Object.assign(document.createElement("a"), { href, download: name });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    } catch {
      toast.error(t("offline"));
    } finally {
      setPending(false);
    }
  }

  return { pending, download };
}
