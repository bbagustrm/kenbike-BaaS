import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

import { InfoPage } from "@/components/shared/info-page";
import { StoreContact } from "@/components/shared/store-contact";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Contact");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default function ContactPage() {
  const t = useTranslations("Contact");
  return (
    <InfoPage title={t("title")} description={t("description")}>
      <StoreContact />

      <h2>{t("chatTitle")}</h2>
      <p>
        {t.rich("chat", {
          messages: (chunks) => <Link href="/account/messages?new=1">{chunks}</Link>,
        })}
      </p>

      <h2>{t("tipsTitle")}</h2>
      <ul>
        <li>
          {t.rich("tips.orderNumber", {
            b: (chunks) => <strong>{chunks}</strong>,
            orders: (chunks) => <Link href="/account/orders">{chunks}</Link>,
          })}
        </li>
        <li>{t("tips.damaged")}</li>
        <li>{t("tips.hours")}</li>
      </ul>

      <p>
        {t.rich("policies", {
          returns: (chunks) => <Link href="/returns">{chunks}</Link>,
          terms: (chunks) => <Link href="/terms">{chunks}</Link>,
        })}
      </p>
    </InfoPage>
  );
}
