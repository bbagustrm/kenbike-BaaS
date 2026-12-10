import type { Messages } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { MergeMessages } from "./merge-messages";

type Namespace = keyof Messages;

/**
 * Namespaces read by the layout's Client Components on every page (navbar, cart drawer,
 * search, menus). Only client namespaces reach the browser; Server Components read the
 * full catalog on the server.
 */
export const GLOBAL_CLIENT_NAMESPACES = [
  "Cart",
  "Common",
  "Error",
  "LocaleSwitcher",
  "Navigation",
  "RatingStars",
  "Search",
  "ThemeToggle",
  "Ui",
  "UserMenu",
] as const satisfies readonly Namespace[];

export function pickMessages(messages: Messages, namespaces: readonly Namespace[]) {
  return Object.fromEntries(namespaces.map((key) => [key, messages[key]]));
}

/**
 * Sends a page's own client namespaces (forms, dialogs) only to the pages that use them,
 * instead of shipping every namespace with every page.
 */
export async function ClientMessages({
  namespaces,
  children,
}: {
  namespaces: readonly Namespace[];
  children: ReactNode;
}) {
  const messages = await getMessages();
  return <MergeMessages messages={pickMessages(messages, namespaces)}>{children}</MergeMessages>;
}
