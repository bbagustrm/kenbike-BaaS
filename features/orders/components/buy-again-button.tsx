"use client";

import { RotateCcwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { buyAgain } from "@/features/cart";

export function BuyAgainButton({ orderNumber }: { orderNumber: string }) {
  const t = useTranslations("Orders");
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => startTransition(async () => void (await buyAgain(orderNumber)))}
    >
      {pending ? <Spinner /> : <RotateCcwIcon />}
      {t("buyAgain")}
    </Button>
  );
}
