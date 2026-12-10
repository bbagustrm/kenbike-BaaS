import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AdminPageHeader } from "@/features/admin";
import { StoreSettingsForm } from "@/features/admin/settings/components/store-settings-form";
import { getStoreSettingsForm } from "@/features/admin/settings/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.settings");
  return { title: t("title") };
}

export default async function StoreSettingsPage() {
  const [initial, t] = await Promise.all([
    getStoreSettingsForm(),
    getTranslations("Admin.settings"),
  ]);
  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title={t("title")}
        description={initial ? t("description") : t("descriptionEmpty")}
      />
      <StoreSettingsForm initial={initial} />
    </div>
  );
}
