import { notFound } from "next/navigation";

// Always a 404, so there's no navigation to validate (Next skips its own /_not-found too).
export const instant = false;

/** Unknown paths: render the localized not-found page inside the layout. */
export default function CatchAllPage() {
  notFound();
}
