import type { Area } from "@/lib/biteship/types";

export type { Area };

export type Address = {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  addressLine: string;
  /** Biteship area; null for older addresses without one (must be edited). */
  area: Area | null;
  note: string | null;
  isDefault: boolean;
};

/** Max addresses per user (matches the DB trigger). */
export const MAX_ADDRESSES = 20;
