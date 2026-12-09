import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";

import { isLocale, routing } from "@/i18n/routing";
import { publicEnv } from "@/lib/env/public";

import { Providers } from "./providers";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * Namespaces read by Client Components. Only these are sent to the browser; Server
 * Components read the full catalog on the server.
 */
const CLIENT_NAMESPACES = [
  "Cart",
  "Common",
  "Error",
  "LocaleSwitcher",
  "Navigation",
  "RatingStars",
  "Search",
  "ThemeToggle",
  "UserMenu",
] as const;

// Required with Cache Components: every root param needs at least one prerendered value.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
    title: { default: t("title"), template: "%s · KenBike" },
    description: t("description"),
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  // The segment also catches paths like "/foo.txt"; only real locales render.
  if (!isLocale(locale)) notFound();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider
          messages={Object.fromEntries(CLIENT_NAMESPACES.map((key) => [key, messages[key]]))}
        >
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
