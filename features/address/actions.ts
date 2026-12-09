"use server";

import { refresh } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

import type { ActionState } from "@/lib/action-state";
import { BiteshipError, searchAreas as biteshipSearchAreas } from "@/lib/biteship/client";
import { dbErrorMessage } from "@/lib/db-errors";
import { rateLimit } from "@/lib/rate-limit";
import { getValidationT, serverError } from "@/lib/server-error";
import { createClient } from "@/lib/supabase/server";

import { addressFormSchema, type AddressFormValues } from "./schemas";
import type { Area } from "./types";

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

async function notLoggedIn(): Promise<ActionState> {
  return { status: "error", message: await serverError("sessionExpired") };
}

async function notFound(): Promise<ActionState> {
  return { status: "error", message: await serverError("db.address_not_found") };
}

async function done(key: "added" | "updated" | "primaryChanged" | "deleted"): Promise<ActionState> {
  const t = await getTranslations("Address.notices");
  return { status: "success", message: t(key) };
}

const searchSchema = z.string().trim().min(3).max(60);

/** District/city autocomplete (Biteship Maps). Signed-in users only, to protect the API key. */
export async function searchAreas(query: string): Promise<{ areas: Area[]; error?: string }> {
  const { userId } = await session();
  if (!userId) return { areas: [], error: await serverError("sessionExpired") };
  const parsed = searchSchema.safeParse(query);
  if (!parsed.success) return { areas: [] };
  if (!(await rateLimit("searchAreas", userId)))
    return { areas: [], error: await serverError("rateLimited") };
  try {
    return { areas: (await biteshipSearchAreas(parsed.data)).slice(0, 20) };
  } catch (error) {
    const t = await getTranslations("Address.notices");
    return {
      areas: [],
      error:
        error instanceof BiteshipError
          ? await serverError(`shipping.${error.reason}`)
          : t("searchFailed"),
    };
  }
}

function toRow(values: AddressFormValues) {
  const area = values.area!;
  return {
    label: values.label,
    recipient_name: values.recipientName,
    phone: values.phone,
    address_line: values.addressLine,
    district: area.district || null,
    city: area.city,
    province: area.province,
    postal_code: area.postalCode,
    biteship_area_id: area.id,
    note: values.note,
    is_default: values.isDefault,
  };
}

async function invalid(error: z.ZodError): Promise<ActionState> {
  const t = await getTranslations("Address.notices");
  return {
    status: "error",
    message: t("invalid"),
    fieldErrors: z.flattenError(error).fieldErrors as ActionState["fieldErrors"],
  };
}

/** Create (`id` null) or update one of the user's addresses. */
export async function saveAddress(id: string | null, input: unknown): Promise<ActionState> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  if (id !== null && !z.uuid().safeParse(id).success) return notFound();
  const parsed = addressFormSchema(await getValidationT()).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const row = toRow(parsed.data);
  if (id === null) {
    const { error } = await supabase.from("addresses").insert({ ...row, profile_id: userId });
    if (error) return { status: "error", message: await dbErrorMessage(error) };
  } else {
    // The default address cannot be unset directly (see trigger); ignore is_default=false.
    const { is_default, ...rest } = row;
    const { data, error } = await supabase
      .from("addresses")
      .update(is_default ? row : rest)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) return { status: "error", message: await dbErrorMessage(error) };
    if (!data) return notFound();
  }

  refresh();
  return done(id ? "updated" : "added");
}

export async function setDefaultAddress(id: string): Promise<ActionState> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  if (!z.uuid().safeParse(id).success) return notFound();

  const { data, error } = await supabase
    .from("addresses")
    .update({ is_default: true })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (!data) return notFound();

  refresh();
  return done("primaryChanged");
}

export async function deleteAddress(id: string): Promise<ActionState> {
  const { supabase, userId } = await session();
  if (!userId) return notLoggedIn();
  if (!z.uuid().safeParse(id).success) return notFound();

  const { data, error } = await supabase
    .from("addresses")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { status: "error", message: await dbErrorMessage(error) };
  if (!data) return notFound();

  refresh();
  return done("deleted");
}
