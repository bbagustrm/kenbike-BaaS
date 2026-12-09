import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

import { Container } from "./container";
import { getNavLinks } from "./nav-links";

const INFO_LINKS = [
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
  { href: "/terms", key: "terms" },
  { href: "/privacy", key: "privacy" },
  { href: "/returns", key: "returns" },
] as const;

export async function Footer() {
  const [links, t] = await Promise.all([getNavLinks(), getTranslations("Footer")]);
  return (
    <footer className="mt-auto border-t bg-muted/30">
      <Container className="grid gap-8 py-10 sm:grid-cols-3">
        <div className="space-y-2">
          <p className="text-lg font-bold">KenBike</p>
          <p className="text-sm text-muted-foreground">{t("tagline")}</p>
        </div>
        <FooterColumn title={t("shop")} links={links} />
        <FooterColumn
          title={t("info")}
          links={INFO_LINKS.map(({ href, key }) => ({ href, label: t(key) }))}
        />
      </Container>
      <Container className="border-t py-4 text-xs text-muted-foreground">
        {t("copyright")}
      </Container>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">{title}</p>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:text-foreground">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
