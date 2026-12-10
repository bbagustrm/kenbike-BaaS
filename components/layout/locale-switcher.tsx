"use client";

import { useLocale, useTranslations } from "next-intl";

import { FlagIcon } from "@/components/shared/flag-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPathname } from "@/i18n/navigation";
import {
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  routing,
  stripLocalePrefix,
} from "@/i18n/routing";

/** Flag button next to the avatar: switches the language and remembers the choice. */
export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();

  function select(next: unknown) {
    if (!isLocale(next) || next === locale) return;
    // Read by proxy.ts, so Indonesian links (shared, bookmarked) open in this language too.
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    // A signed-in account's emails follow the language too. keepalive lets the request
    // finish while the page reloads; the server ignores it for guests.
    void fetch("/api/account/language", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: next }),
      keepalive: true,
    }).catch(() => {});
    const { pathname, search, hash } = window.location;
    const target = getPathname({ href: stripLocalePrefix(pathname), locale: next });
    // Full load: the root layout (<html lang>, messages) changes with the locale anyway.
    window.location.replace(`${target}${search}${hash}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={t("label", { language: t(locale) })} />
        }
      >
        <FlagIcon locale={locale} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup value={locale} onValueChange={select}>
          <DropdownMenuLabel>{t("title")}</DropdownMenuLabel>
          {routing.locales.map((code) => (
            <DropdownMenuRadioItem key={code} value={code} lang={code} className="gap-2.5">
              <FlagIcon locale={code} />
              {t(code)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
