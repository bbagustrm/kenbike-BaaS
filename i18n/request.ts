import { locale as rootLocale } from "next/root-params";
import { getRequestConfig } from "next-intl/server";

import { isLocale, routing } from "./routing";

export default getRequestConfig(async ({ locale, requestLocale }) => {
  // An explicit getTranslations({ locale }) wins. Otherwise the [locale] segment, which keeps
  // pages static; Server Actions and Route Handlers can't read it, so they use the header
  // that the next-intl middleware in proxy.ts adds to every page request.
  const requested = locale ?? (await (segmentLocale() ?? requestLocale));
  const resolved = isLocale(requested) ? requested : routing.defaultLocale;

  return {
    locale: resolved,
    messages: (await import(`../messages/${resolved}.json`)).default,
    // Server (UTC) and browser must format dates alike; the shop runs on WIB.
    timeZone: "Asia/Jakarta",
  };
});

function segmentLocale(): Promise<string> | undefined {
  try {
    return rootLocale();
  } catch {
    // Thrown synchronously in Server Actions and Route Handlers only; during rendering it
    // never throws, so prerendering behaves as usual.
    return undefined;
  }
}
