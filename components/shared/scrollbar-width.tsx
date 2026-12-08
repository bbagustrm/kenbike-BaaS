"use client";

import { useEffect } from "react";

/**
 * Writes the reserved scrollbar gutter width to `--scrollbar-width`. Base UI locks
 * scroll with `scrollbar-gutter: stable`, leaving fixed overlays/sheets short of the
 * right edge; they use this variable to cover the gap.
 */
export function ScrollbarWidth() {
  useEffect(() => {
    const html = document.documentElement;
    const update = () => {
      // The stable gutter does not show in html.clientWidth but narrows <body>
      // (body has no margin, see preflight).
      const width = Math.max(0, window.innerWidth - document.body.clientWidth);
      html.style.setProperty("--scrollbar-width", `${width}px`);
    };
    update();
    // Scroll lock changes <html>'s style attribute.
    const observer = new MutationObserver(update);
    observer.observe(html, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return null;
}
