import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

import { InfoPage } from "@/components/shared/info-page";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("About");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

const REASONS = ["stock", "payment", "shipping", "tracking"] as const;

export default function AboutPage() {
  const t = useTranslations("About");
  return (
    <InfoPage title={t("title")} description={t("description")}>
      <p>{t("intro")}</p>

      <h2>{t("whyTitle")}</h2>
      <ul>
        {REASONS.map((key) => (
          <li key={key}>{t(`why.${key}`)}</li>
        ))}
      </ul>

      <h2>{t("helpTitle")}</h2>
      <p>{t.rich("help", { contact: (chunks) => <Link href="/contact">{chunks}</Link> })}</p>
    </InfoPage>
  );
}
