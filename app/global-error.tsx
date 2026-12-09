"use client";

import * as Sentry from "@sentry/nextjs";
// The intl provider lives in the root layout that just failed, so the locale comes from the URL.
// eslint-disable-next-line no-restricted-imports
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { localeFromPathname } from "@/i18n/routing";

import "./globals.css";

const TEXT = {
  id: {
    title: "Terjadi kesalahan",
    description: "Maaf, ada yang tidak beres. Silakan coba lagi.",
    code: "Kode",
    retry: "Coba lagi",
  },
  en: {
    title: "Something went wrong",
    description: "Sorry, something broke on our end. Please try again.",
    code: "Code",
    retry: "Try again",
  },
} as const;

/** Catches root layout errors (outside app/[locale]/error.tsx's reach). */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const locale = localeFromPathname(usePathname() ?? "") === "en" ? "en" : "id";
  const text = TEXT[locale];

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang={locale}>
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <title>{`${text.title} · KenBike`}</title>
        <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
        <p className="max-w-md text-muted-foreground">
          {text.description}
          {error.digest && (
            <span className="mt-2 block font-mono text-xs">
              {text.code}: {error.digest}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {text.retry}
        </button>
      </body>
    </html>
  );
}
