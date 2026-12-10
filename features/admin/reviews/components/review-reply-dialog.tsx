"use client";

import { MessageSquareReplyIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { MAX_REVIEW_LENGTH } from "@/features/reviews/schemas";

import { replyReview } from "../actions";

/** Reply to a review or edit the reply; clearing the text removes it. */
export function ReviewReplyDialog({
  reviewId,
  reviewerName,
  initial,
}: {
  reviewId: string;
  reviewerName: string;
  initial: string | null;
}) {
  const id = useId();
  const t = useTranslations("Admin.reviews.reply");
  const tAdmin = useTranslations("Admin");
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <MessageSquareReplyIcon />
        {initial ? t("edit") : t("trigger")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form
          key={String(open)}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const reply = String(new FormData(event.currentTarget).get("reply") ?? "");
            startTransition(async () => {
              const result = await replyReview(reviewId, reply);
              if (result.status === "error") return void toast.error(result.message);
              toast.success(result.message);
              setOpen(false);
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title", { name: reviewerName })}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          <Textarea
            id={`${id}-reply`}
            name="reply"
            aria-label={t("label")}
            rows={4}
            maxLength={MAX_REVIEW_LENGTH}
            defaultValue={initial ?? ""}
            placeholder={t("placeholder")}
            autoFocus
          />
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              {tAdmin("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
