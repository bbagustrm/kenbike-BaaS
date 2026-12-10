"use server";

import { refresh } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { ActionState } from "@/lib/action-state";
import { dbErrorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import { assertAdminAction } from "../guard";

const schema = z.object({ userId: z.uuid(), role: z.enum(["admin", "customer"]) });

/** Changes a role via the admin_set_role RPC (refuses to demote the last admin). */
export async function setUserRole(userId: string, role: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;
  const t = await getTranslations("Admin.users.notices");
  const parsed = schema.safeParse({ userId, role });
  if (!parsed.success) return { status: "error", message: t("invalid") };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", {
    p_user_id: parsed.data.userId,
    p_role: parsed.data.role,
  });
  if (error) return { status: "error", message: await dbErrorMessage(error) };

  refresh();
  return {
    status: "success",
    message: parsed.data.role === "admin" ? t("promoted") : t("revoked"),
  };
}
