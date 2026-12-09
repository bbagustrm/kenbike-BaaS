import type { routing } from "@/i18n/routing";
import type messages from "@/messages/id.json";

// Typed locales and message keys: a typo in t("…") or a missing key fails typecheck.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
