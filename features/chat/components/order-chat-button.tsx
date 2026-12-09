"use client";

import { MessageCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import { adminOpenOrderConversation, openOrderConversation } from "../actions";

/** Opens this order's chat (created if missing). `admin` → admin inbox. */
export function OrderChatButton({
  orderId,
  admin = false,
  size = "default",
}: {
  orderId: string;
  admin?: boolean;
  size?: "default" | "sm";
}) {
  const t = useTranslations("Chat");
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size={size}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          // Success redirects on the server; only errors come back here.
          const result = await (admin ? adminOpenOrderConversation : openOrderConversation)(
            orderId,
          );
          if (result?.status === "error") toast.error(result.message);
        })
      }
    >
      {pending ? <Spinner /> : <MessageCircleIcon />}
      {admin ? t("chatBuyer") : t("askAboutOrder")}
    </Button>
  );
}
