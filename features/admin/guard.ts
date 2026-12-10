import "server-only";

import type { ActionState } from "@/lib/action-state";
import { getCurrentUser } from "@/lib/auth/session";
import { serverError } from "@/lib/server-error";

/**
 * Admin Server Action guard: returns an error ActionState instead of throwing so
 * forms can show it. RLS and RPCs still re-check.
 */
export async function assertAdminAction(): Promise<ActionState | null> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };
  if (user.role !== "admin") return { status: "error", message: await serverError("db.forbidden") };
  return null;
}
