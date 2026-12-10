import { useLocale, useTranslations } from "next-intl";
import type { ComponentType } from "react";

import { InfoPage } from "@/components/shared/info-page";
import { type Locale, routing } from "@/i18n/routing";
import { formatDate } from "@/lib/format";

/**
 * Terms, privacy and returns. Each language is one whole document, not split into
 * messages: legal text is read and reviewed as a piece. The Indonesian one is binding.
 */
export function LegalPage({
  page,
  updatedAt,
  content,
}: {
  page: "terms" | "privacy" | "returns";
  /** ISO date of the last change to the text, e.g. "2026-10-14". */
  updatedAt: string;
  content: Record<Locale, ComponentType>;
}) {
  const t = useTranslations("Legal");
  const locale = useLocale();
  const Content = content[locale];
  return (
    <InfoPage
      title={t(`${page}.title`)}
      lastUpdated={t("lastUpdated", { date: formatDate(updatedAt, locale) })}
    >
      {locale !== routing.defaultLocale && <p className="italic">{t("translationNote")}</p>}
      <Content />
    </InfoPage>
  );
}
