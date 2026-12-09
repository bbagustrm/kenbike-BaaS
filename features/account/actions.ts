"use server";

import { refresh } from "next/cache";

import type { ActionState } from "@/lib/action-state";
import { getCurrentUser } from "@/lib/auth/session";
import { getValidationT, serverError, validationError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";
import { formDataToObject } from "@/lib/validation";

import { profileSchema } from "./schemas";

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: await serverError("sessionExpired") };

  const values = formDataToObject(formData);
  const parsed = profileSchema(await getValidationT()).safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  // RLS limits this to the user's own row; column grants allow only these columns.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", user.id);

  if (error) return { status: "error", message: "Gagal menyimpan profil. Coba lagi.", values };

  refresh();
  return { status: "success", message: "Profil tersimpan." };
}
