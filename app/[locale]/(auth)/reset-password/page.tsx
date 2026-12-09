import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ResetPasswordForm } from "@/features/auth";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";

import { AuthHeading } from "../auth-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.reset");
  return { title: t("metaTitle") };
}

export default function ResetPasswordPage() {
  const t = useTranslations("Auth.reset");
  return (
    <>
      <AuthHeading title={t("title")} />
      <Suspense fallback={<Skeleton className="h-56 w-full" />}>
        <ResetGate />
      </Suspense>
    </>
  );
}

/** Only useful with the session created by the emailed reset link. */
async function ResetGate() {
  const user = await getCurrentUser();
  if (user) return <ResetPasswordForm />;

  const t = await getTranslations("Auth.reset");
  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-muted-foreground">{t("invalidLink")}</p>
      <Link href="/forgot-password" className={buttonVariants({ className: "w-full" })}>
        {t("requestNew")}
      </Link>
    </div>
  );
}
