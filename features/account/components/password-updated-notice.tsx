"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { FormAlert } from "@/components/shared/form-alert";

export function PasswordUpdatedNotice() {
  const t = useTranslations("Account");
  if (useSearchParams().get("password") !== "updated") return null;
  return <FormAlert state={{ status: "success", message: t("passwordUpdated") }} />;
}
