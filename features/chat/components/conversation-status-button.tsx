"use client";

import { CheckCheckIcon, RotateCcwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import { setConversationStatus } from "../actions";
import type { ConversationStatus } from "../schemas";

/** Admin: mark a conversation done or reopen it. */
export function ConversationStatusButton({
  conversationId,
  status,
}: {
  conversationId: string;
  status: ConversationStatus;
}) {
  const t = useTranslations("Admin.messages");
  const [pending, startTransition] = useTransition();
  const next = status === "open" ? "closed" : "open";
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setConversationStatus(conversationId, next);
          if (result.status === "error") toast.error(result.message);
          else toast.success(result.message);
        })
      }
    >
      {pending ? <Spinner /> : next === "closed" ? <CheckCheckIcon /> : <RotateCcwIcon />}
      {next === "closed" ? t("markClosed") : t("reopen")}
    </Button>
  );
}
