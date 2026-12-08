import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { createPublicClient } from "@/lib/supabase/public";

export type StoreInfo = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
};

const FALLBACK: StoreInfo = { name: "KenBike", phone: null, email: null, address: null };

/**
 * Store contact info for public pages (Contact, policies, footer). store_settings is
 * admin-only, so the public_store_info RPC exposes just the contact columns to the anon
 * key (also at build/prerender in CI). Cached; refreshed via updateTag("store-info")
 * when the admin saves.
 */
export async function getStoreInfo(): Promise<StoreInfo> {
  "use cache";
  cacheTag("store-info");
  cacheLife("days");

  const { data, error } = await createPublicClient().rpc("public_store_info").maybeSingle();
  if (error) throw new Error(`getStoreInfo: ${error.message}`);
  if (!data) return FALLBACK;

  return {
    name: data.store_name,
    phone: data.phone,
    email: data.email,
    address: `${data.address_line}, ${data.city}, ${data.province} ${data.postal_code}`,
  };
}

/** Local "0812…" number → WhatsApp link "62812…". */
export function whatsappUrl(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}
