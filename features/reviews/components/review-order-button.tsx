"use client";

import { StarIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { type ReviewableOrder, ReviewFormDialog } from "./review-form-dialog";

/** "Beri ulasan" button on a delivered, unreviewed order. */
export function ReviewOrderButton({ order, userId }: { order: ReviewableOrder; userId: string }) {
  const t = useTranslations("ReviewForm");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <StarIcon />
        {t("review")}
      </Button>
      <ReviewFormDialog order={order} userId={userId} open={open} onOpenChange={setOpen} />
    </>
  );
}
