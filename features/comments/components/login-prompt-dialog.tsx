"use client";

import { LogInIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link } from "@/i18n/navigation";

/** Guests who want to comment: prompt sign-in, then return to the product. */
export function LoginPromptDialog({
  open,
  onOpenChange,
  next,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  next: string;
}) {
  const t = useTranslations("Comments");
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("loginTitle")}</DialogTitle>
          <DialogDescription>{t("loginDescription")}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Link href={`/register${query}`} className={buttonVariants({ variant: "outline" })}>
            {t("register")}
          </Link>
          <Link href={`/login${query}`} className={buttonVariants()}>
            <LogInIcon />
            {t("signIn")}
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
