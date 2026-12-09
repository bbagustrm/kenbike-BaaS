import { z } from "zod";

import { IMAGE_OR_PDF_TYPES, MAX_UPLOAD_BYTES } from "@/lib/uploads";
import type { ValidationT } from "@/lib/validation";
import type { Database } from "@/types/database.types";

export type MessageSender = Database["public"]["Enums"]["message_sender"];
export type ConversationStatus = Database["public"]["Enums"]["conversation_status"];

export const CHAT_BUCKET = "chat-attachments";
export const MAX_ATTACHMENTS = 5;
export const MAX_MESSAGE_LENGTH = 4000;
export const MESSAGES_PAGE_SIZE = 40;

export const ATTACHMENT_TYPES = IMAGE_OR_PDF_TYPES;

export type Attachment = { path: string; name: string; type: string; size: number };

export type ChatMessage = {
  id: string;
  senderRole: MessageSender;
  senderId: string | null;
  body: string;
  attachments: Attachment[];
  createdAt: string;
};

/** Attachment path: `{conversationId}/{uuid}.{ext}` (Storage policy and RPC check the folder). */
export function attachmentPath(conversationId: string, id: string, ext: string): string {
  return `${conversationId}/${id}.${ext}`;
}

/** Attachment validation error message, or null if valid. */
export function validateAttachmentFile(
  file: { type: string; size: number },
  t: ValidationT,
): string | null {
  if (!(file.type in ATTACHMENT_TYPES)) return t("attachmentType");
  if (file.size > MAX_UPLOAD_BYTES) return t("attachmentSize", { mb: MAX_UPLOAD_BYTES / 2 ** 20 });
  return null;
}

const attachmentSchema = z.object({
  path: z.string().max(200),
  name: z.string().trim().min(1).max(200),
  type: z.enum(Object.keys(ATTACHMENT_TYPES) as [keyof typeof ATTACHMENT_TYPES]),
  size: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
});

export const sendSchema = (t: ValidationT) =>
  z
    .object({
      body: z
        .string()
        .trim()
        .max(MAX_MESSAGE_LENGTH, { error: t("messageMax", { max: MAX_MESSAGE_LENGTH }) }),
      attachments: z.array(attachmentSchema).max(MAX_ATTACHMENTS, {
        error: t("attachmentsMax", { max: MAX_ATTACHMENTS }),
      }),
    })
    .refine((v) => v.body.length > 0 || v.attachments.length > 0, {
      error: t("messageEmpty"),
    });

export const startSchema = (t: ValidationT) =>
  z.object({
    subject: z
      .string()
      .trim()
      .min(3, { error: t("subjectMin", { min: 3 }) })
      .max(120, { error: t("subjectMax", { max: 120 }) }),
    body: z
      .string()
      .trim()
      .min(1, { error: t("messageRequired") })
      .max(MAX_MESSAGE_LENGTH),
  });

/** Parses the `attachments` jsonb column into a UI-safe list. */
export function parseAttachments(value: unknown): Attachment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = attachmentSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export function toChatMessage(row: {
  id: string;
  sender_role: MessageSender;
  sender_id: string | null;
  body: string;
  attachments: unknown;
  created_at: string;
}): ChatMessage {
  return {
    id: row.id,
    senderRole: row.sender_role,
    senderId: row.sender_id,
    body: row.body,
    attachments: parseAttachments(row.attachments),
    createdAt: row.created_at,
  };
}

/** Admin inbox filter (value = `?status=`). */
export const INBOX_FILTERS = {
  needs_reply: "Butuh balasan",
  open: "Terbuka",
  closed: "Selesai",
  all: "Semua",
} as const;
export type InboxFilter = keyof typeof INBOX_FILTERS;

export const INBOX_KINDS = { general: "Umum", order: "Pesanan" } as const;
export type InboxKind = keyof typeof INBOX_KINDS;
