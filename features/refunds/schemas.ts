import { z } from "zod";

import { IMAGE_OR_PDF_TYPES, MAX_UPLOAD_BYTES } from "@/lib/uploads";
import type { ValidationT } from "@/lib/validation";
import type { Database } from "@/types/database.types";

export type RefundStatus = Database["public"]["Enums"]["refund_status"];

export const REFUND_PROOF_BUCKET = "refund-proofs";
export const PROOF_TYPES = IMAGE_OR_PDF_TYPES;

/** Paid orders not yet picked up by the courier (same rule as the cancel_paid_order RPC). */
export function isCancellable(paymentStatus: string, shippingStatus: string | null): boolean {
  return (
    paymentStatus === "paid" &&
    (shippingStatus === null || shippingStatus === "pending" || shippingStatus === "processing")
  );
}

/**
 * Common cancellation reasons (buyers and admins), worded by Refunds.reasons.<key>. The
 * Indonesian text is what gets stored, so admins and the chat log read one language.
 */
export const CANCEL_REASONS = {
  changeProduct: "Ingin mengganti produk/varian",
  changeAddress: "Ingin mengganti alamat pengiriman",
  changedMind: "Berubah pikiran",
  outOfStock: "Stok tidak tersedia",
  damaged: "Barang rusak/cacat sebelum dikirim",
} as const;

export type CancelReason = keyof typeof CANCEL_REASONS;

/** Preset key of a stored reason, to show it translated; undefined for free text. */
export function cancelReasonKey(reason: string): CancelReason | undefined {
  return (Object.keys(CANCEL_REASONS) as CancelReason[]).find(
    (key) => CANCEL_REASONS[key] === reason,
  );
}

export const cancelSchema = (t: ValidationT) =>
  z.object({
    reason: z
      .string()
      .trim()
      .min(3, { error: t("cancelReasonRequired") })
      .max(500, { error: t("cancelReasonMax", { max: 500 }) }),
    restock: z.boolean().default(true),
  });

export const accountSchema = (t: ValidationT) =>
  z.object({
    bankName: z
      .string()
      .trim()
      .min(2, { error: t("bankNameRequired") })
      .max(50, { error: t("bankNameTooLong") }),
    accountNumber: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^\d{5,30}$/, { error: t("accountNumberInvalid") })),
    accountHolder: z
      .string()
      .trim()
      .min(2, { error: t("accountHolderRequired") })
      .max(100, { error: t("accountHolderTooLong") }),
  });

export type RefundAccount = z.infer<ReturnType<typeof accountSchema>>;

export const completeSchema = (t: ValidationT) =>
  z
    .object({
      proofPath: z.string().nullable(),
      note: z
        .string()
        .trim()
        .max(1000, { error: t("noteMax", { max: 1000 }) })
        .transform((v) => v || null),
    })
    .refine((v) => v.proofPath || v.note, { error: t("proofOrNote") });

/** Proof path in the bucket: `{orderId}/{id}.{ext}` (policy and RPC check the order folder). */
export function refundProofPath(orderId: string, id: string, ext: string): string {
  return `${orderId}/${id}.${ext}`;
}

export function isRefundProofPath(orderId: string, path: string): boolean {
  return new RegExp(`^${orderId}/[0-9a-f-]{36}\\.(jpg|png|webp|pdf)$`).test(path);
}

/** Proof file validation error message, or null if valid. */
export function validateProofFile(
  file: { type: string; size: number },
  t: ValidationT,
): string | null {
  if (!(file.type in PROOF_TYPES)) return t("proofType");
  if (file.size > MAX_UPLOAD_BYTES) return t("proofSize", { mb: MAX_UPLOAD_BYTES / 2 ** 20 });
  return null;
}

const ACCOUNT_REMINDER_MS = 2 * 24 * 60 * 60 * 1000;

/** Bank details missing for over 2 days after cancellation: the admin should follow up. */
export function isAccountOverdue(status: RefundStatus, createdAt: string, now: number): boolean {
  return status === "awaiting_account" && now - Date.parse(createdAt) > ACCOUNT_REMINDER_MS;
}
