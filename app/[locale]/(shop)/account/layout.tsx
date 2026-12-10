import { useTranslations } from "next-intl";

import { Container } from "@/components/layout/container";
import { AccountNav } from "@/features/account";
import { ClientMessages } from "@/i18n/client-messages";

// Every client component used across the account pages (forms, dialogs, chat, payment).
const NAMESPACES = [
  "Account",
  "Address",
  "Chat",
  "Checkout",
  "Orders",
  "Refunds",
  "ReviewForm",
  "Validation",
] as const;

export default function AccountLayout({ children }: LayoutProps<"/[locale]/account">) {
  const t = useTranslations("Account");
  return (
    <Container className="space-y-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      {/* Menu on the left from md up; horizontal tabs above the content on phones. */}
      <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
        <ClientMessages namespaces={NAMESPACES}>
          <aside className="md:sticky md:top-20 md:self-start">
            <AccountNav />
          </aside>
          <div className="min-w-0">{children}</div>
        </ClientMessages>
      </div>
    </Container>
  );
}
