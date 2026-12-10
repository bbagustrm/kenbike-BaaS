import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPage } from "../legal-page";
import { PrivacyEn } from "./privacy-en";
import { PrivacyId } from "./privacy-id";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Legal.privacy");
  return { title: t("title"), description: t("description") };
}

export default function PrivacyPage() {
  return (
    <LegalPage page="privacy" updatedAt="2026-12-10" content={{ id: PrivacyId, en: PrivacyEn }} />
  );
}
