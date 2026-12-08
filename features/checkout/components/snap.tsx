"use client";

import Script from "next/script";

import { publicEnv } from "@/lib/env/public";

type SnapResult = "success" | "pending" | "error" | "close";

type SnapCallbacks = {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
};

declare global {
  interface Window {
    snap?: { pay: (token: string, callbacks: SnapCallbacks) => void };
  }
}

const CLIENT_KEY = publicEnv.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
// Sandbox client keys always start with "SB-".
const SNAP_URL = CLIENT_KEY?.startsWith("SB-")
  ? "https://app.sandbox.midtrans.com/snap/snap.js"
  : "https://app.midtrans.com/snap/snap.js";

/** Loads snap.js once; place it on pages that can open payment. */
export function SnapScript() {
  if (!CLIENT_KEY) return null;
  return <Script src={SNAP_URL} data-client-key={CLIENT_KEY} strategy="afterInteractive" />;
}

/**
 * Opens the Snap popup. Client callbacks only drive navigation; the real payment
 * status comes from the webhook (read from the DB on the finish page).
 */
export function openSnap(token: string): Promise<SnapResult> {
  return new Promise((resolve, reject) => {
    if (!window.snap) {
      reject(new Error("Snap belum termuat"));
      return;
    }
    window.snap.pay(token, {
      onSuccess: () => resolve("success"),
      onPending: () => resolve("pending"),
      onError: () => resolve("error"),
      onClose: () => resolve("close"),
    });
  });
}
