"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

import { CHAT_BUCKET } from "../schemas";

const TTL_SECONDS = 60 * 60;

/**
 * Signed URLs for attachments in the private bucket ("" = unavailable), fetched in
 * batches and kept while mounted. Storage policy limits them to participants.
 */
export function useAttachmentUrls(paths: readonly string[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.join("|");

  useEffect(() => {
    const missing = paths.filter((p) => !(p in urls));
    if (missing.length === 0) return;
    let cancelled = false;
    createClient()
      .storage.from(CHAT_BUCKET)
      .createSignedUrls(missing, TTL_SECONDS)
      .then(({ data }) => {
        if (cancelled || !data) return;
        setUrls((prev) => {
          const next = { ...prev };
          // "" = failed (e.g. file deleted); the UI shows "tidak tersedia".
          for (const [i, item] of data.entries())
            next[item.path ?? missing[i]!] = item.signedUrl ?? "";
          return next;
        });
      });
    return () => {
      cancelled = true;
    };
    // `urls` is deliberately not a dependency: only new paths trigger a request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return urls;
}
