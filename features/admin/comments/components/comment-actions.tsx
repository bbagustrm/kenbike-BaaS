"use client";

import { EyeIcon, EyeOffIcon, ReplyIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { MAX_COMMENT_LENGTH } from "@/features/comments/types";

import { adminReplyComment, deleteComment, setCommentHidden } from "../actions";

/** Hide/show and delete for one comment or reply. */
export function CommentModeration({
  commentId,
  hidden,
  isReply = false,
}: {
  commentId: string;
  hidden: boolean;
  isReply?: boolean;
}) {
  const t = useTranslations("Admin.comments.moderation");
  const tAdmin = useTranslations("Admin");
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex gap-1">
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await setCommentHidden(commentId, !hidden);
            if (result.status === "error") toast.error(result.message);
            else toast.success(result.message);
          })
        }
      >
        {pending ? <Spinner /> : hidden ? <EyeIcon /> : <EyeOffIcon />}
        {hidden ? t("show") : t("hide")}
      </Button>
      <ConfirmDialog
        trigger={<Button variant="ghost" size="sm" className="text-destructive" />}
        triggerLabel={tAdmin("delete")}
        title={isReply ? t("deleteReplyTitle") : t("deleteCommentTitle")}
        description={isReply ? t("deleteReplyDescription") : t("deleteCommentDescription")}
        confirmLabel={tAdmin("delete")}
        destructive
        onConfirm={() => deleteComment(commentId)}
      />
    </div>
  );
}

/** Admin reply form (shown with an Admin badge on the product page). */
export function AdminReplyForm({ productId, commentId }: { productId: string; commentId: string }) {
  const t = useTranslations("Admin.comments.reply");
  const tCommon = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <ReplyIcon />
        {t("trigger")}
      </Button>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await adminReplyComment(productId, commentId, body);
          if (result.status === "error") return void toast.error(result.message);
          toast.success(result.message);
          setBody("");
          setOpen(false);
        });
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-label={t("label")}
        placeholder={t("placeholder")}
        maxLength={MAX_COMMENT_LENGTH}
        rows={2}
        autoFocus
        disabled={pending}
      />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(false)}
          disabled={pending}
        >
          {tCommon("cancel")}
        </Button>
        <Button type="submit" size="sm" disabled={pending || !body.trim()}>
          {pending && <Spinner />}
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
