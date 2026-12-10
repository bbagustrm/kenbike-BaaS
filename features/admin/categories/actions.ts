"use server";

import { refresh, updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";

import type { ActionState } from "@/lib/action-state";
import { dbErrorMessage } from "@/lib/db-errors";
import { getValidationT, validationError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";
import { formDataToObject } from "@/lib/validation";

import { assertAdminAction } from "../guard";
import { categorySchema } from "./schemas";

function invalidateCatalog() {
  updateTag("categories");
  // Category names appear on product cards and breadcrumbs.
  updateTag("products");
  // Admin tables are uncached: re-render the current page.
  refresh();
}

export async function saveCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;

  const values = formDataToObject(formData);
  const parsed = categorySchema(await getValidationT()).safeParse(values);
  if (!parsed.success) return validationError(parsed.error, values);
  const { id, name, slug, parentId, sortOrder, showInNav } = parsed.data;

  const t = await getTranslations("Admin.categories");
  const supabase = await createClient();

  // Two levels only: a parent must be top-level, and a category with children
  // cannot become a child.
  if (parentId) {
    const fail = (message: string): ActionState => ({
      status: "error",
      fieldErrors: { parentId: [message] },
      values,
    });
    if (parentId === id) return fail(t("errors.selfParent"));

    const { data: parent } = await supabase
      .from("categories")
      .select("parent_id")
      .eq("id", parentId)
      .maybeSingle();
    if (!parent || parent.parent_id) return fail(t("errors.parentNotRoot"));

    if (id) {
      const { count } = await supabase
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("parent_id", id);
      if (count) return fail(t("errors.hasChildren"));
    }
  }

  const row = {
    name,
    slug,
    parent_id: parentId ?? null,
    sort_order: sortOrder,
    show_in_nav: showInNav,
  };
  const { error } = id
    ? await supabase.from("categories").update(row).eq("id", id)
    : await supabase.from("categories").insert(row);

  if (error) {
    const message = await dbErrorMessage(error);
    return error.code === "23505"
      ? { status: "error", fieldErrors: { slug: [message] }, values }
      : { status: "error", message, values };
  }

  invalidateCatalog();
  return { status: "success", message: id ? t("notices.updated") : t("notices.added") };
}

export async function deleteCategory(id: string): Promise<ActionState> {
  const denied = await assertAdminAction();
  if (denied) return denied;

  const t = await getTranslations("Admin.categories");
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("categories")
    .delete({ count: "exact" })
    .eq("id", id);
  if (error) {
    return {
      status: "error",
      message: error.code === "23503" ? t("errors.inUse") : await dbErrorMessage(error),
    };
  }
  if (!count) return { status: "error", message: t("errors.notFound") };

  invalidateCatalog();
  return { status: "success", message: t("notices.deleted") };
}
