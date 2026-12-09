import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

import { ForgotPasswordForm } from "@/features/auth";

import { AuthHeading } from "../auth-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.forgot");
  return { title: t("metaTitle") };
}

export default function ForgotPasswordPage() {
  const t = useTranslations("Auth.forgot");
  return (
    <>
      <AuthHeading title={t("title")} description={t("description")} />
      <ForgotPasswordForm />
    </>
  );
}
