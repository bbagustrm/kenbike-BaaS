import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { publicEnv } from "@/lib/env/public";

const PRIVATE_PATHS = ["/admin", "/account", "/checkout", "/cart"];

export default function robots(): MetadataRoute.Robots {
  const prefixes = routing.locales
    .filter((locale) => locale !== routing.defaultLocale)
    .map((locale) => `/${locale}`);
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        ...PRIVATE_PATHS,
        ...prefixes.flatMap((prefix) => PRIVATE_PATHS.map((path) => `${prefix}${path}`)),
        "/auth/",
        "/api/",
      ],
    },
    sitemap: `${publicEnv.NEXT_PUBLIC_SITE_URL}/sitemap.xml`,
  };
}
