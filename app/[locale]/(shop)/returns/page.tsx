import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPage } from "../legal-page";
import { ReturnsEn } from "./returns-en";
import { ReturnsId } from "./returns-id";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Legal.returns");
  return { title: t("title"), description: t("description") };
}

export default function ReturnsPage() {
  return (
    <LegalPage page="returns" updatedAt="2026-10-14" content={{ id: ReturnsId, en: ReturnsEn }} />
  );
}
