"use client";

import { useEffect } from "react";

let locks = 0;
let saved: { overflow: string; paddingRight: string } | null = null;

/**
 * Locks page scroll without reserving a scrollbar gutter.
 *
 * Base UI's lock uses `scrollbar-gutter: stable`, which leaves fixed elements (sheets,
 * overlays) short of the right edge with classic scrollbars (Windows). Here the
 * scrollbar is hidden and replaced by <body> padding so content doesn't shift.
 * Supports nested locks.
 */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    const body = document.body;
    if (locks === 0) {
      const scrollbarWidth = window.innerWidth - html.clientWidth;
      saved = { overflow: html.style.overflow, paddingRight: body.style.paddingRight };
      html.style.overflow = "hidden";
      if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    }
    locks++;
    return () => {
      locks--;
      if (locks === 0 && saved) {
        html.style.overflow = saved.overflow;
        body.style.paddingRight = saved.paddingRight;
        saved = null;
      }
    };
  }, [active]);
}
