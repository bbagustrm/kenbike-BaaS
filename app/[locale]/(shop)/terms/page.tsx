import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPage } from "../legal-page";
import { TermsEn } from "./terms-en";
import { TermsId } from "./terms-id";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Legal.terms");
  return { title: t("title"), description: t("description") };
}

export default function TermsPage() {
  return <LegalPage page="terms" updatedAt="2026-10-14" content={{ id: TermsId, en: TermsEn }} />;
}
