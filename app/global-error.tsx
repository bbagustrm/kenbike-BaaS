"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import "./globals.css";

/** Menangkap error di root layout (di luar jangkauan app/error.tsx). */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <title>Terjadi kesalahan · KenBike</title>
        <h1 className="text-3xl font-bold tracking-tight">Terjadi kesalahan</h1>
        <p className="max-w-md text-muted-foreground">
          Maaf, ada yang tidak beres. Silakan coba lagi.
          {error.digest && (
            <span className="mt-2 block font-mono text-xs">Kode: {error.digest}</span>
          )}
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Coba lagi
        </button>
      </body>
    </html>
  );
}
