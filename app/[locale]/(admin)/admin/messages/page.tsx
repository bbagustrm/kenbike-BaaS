import { MessagesSquareIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminPageHeader } from "@/features/admin";
import {
  ConversationsLiveRefresh,
  InboxFilters,
  InboxList,
  parseInboxParams,
} from "@/features/chat";
import { listInbox } from "@/features/chat/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.messages");
  return { title: t("title") };
}

export default async function AdminMessagesPage({
  searchParams,
}: PageProps<"/[locale]/admin/messages">) {
  const params = parseInboxParams(await searchParams);
  const [{ items, next }, t] = await Promise.all([
    listInbox(params),
    getTranslations("Admin.messages"),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t("title")} description={t("description")} />
      <InboxFilters params={params} />
      <div className="grid items-start gap-6 lg:grid-cols-[24rem_1fr]">
        <InboxList items={items} params={params} next={next} />
        <div className="hidden h-80 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground lg:flex">
          <MessagesSquareIcon className="size-8" aria-hidden="true" />
          {t("pickConversation")}
        </div>
      </div>
      <ConversationsLiveRefresh />
    </div>
  );
}
