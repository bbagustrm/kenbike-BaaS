import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { RegisterForm } from "@/features/auth";

import { AuthHeading } from "../auth-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.register");
  return { title: t("metaTitle") };
}

export default function RegisterPage() {
  const t = useTranslations("Auth.register");
  return (
    <>
      <AuthHeading title={t("title")} description={t("description")} />
      <Suspense fallback={<Skeleton className="h-[28rem] w-full" />}>
        <RegisterForm />
      </Suspense>
    </>
  );
}
