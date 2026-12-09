import { useId } from "react";

import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/**
 * Language flag (inline SVG, so it looks the same on every OS; emoji flags don't render on
 * Windows). Both flags fill the same 4:3 box; the Union Jack is cropped at the sides.
 */
export function FlagIcon({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-3.5 w-[1.1875rem] shrink-0 overflow-hidden rounded-[2px] ring-1 ring-foreground/15",
        className,
      )}
    >
      {locale === "en" ? <UnitedKingdom /> : <Indonesia />}
    </span>
  );
}

function Indonesia() {
  return (
    <svg viewBox="0 0 3 2" preserveAspectRatio="none" className="size-full">
      <rect width="3" height="1" fill="#CE1126" />
      <rect y="1" width="3" height="1" fill="#FFFFFF" />
    </svg>
  );
}

function UnitedKingdom() {
  // Unique per instance: the flag renders in the trigger and in the menu at once.
  const id = useId();
  const clip = `${id}-clip`;
  const diagonals = `${id}-diagonals`;
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" className="size-full">
      <clipPath id={clip}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      {/* Keeps the red diagonals off-centre (counterchanged), as on the real flag. */}
      <clipPath id={diagonals}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
        <path
          d="M0,0 L60,30 M60,0 L0,30"
          clipPath={`url(#${diagonals})`}
          stroke="#C8102E"
          strokeWidth="4"
        />
        <path d="M30,0 v30 M0,15 h60" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}
