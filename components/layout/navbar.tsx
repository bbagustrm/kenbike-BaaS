import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CartButton } from "@/features/cart";
import { SearchBox } from "@/features/catalog/components/search-box";
import { Link } from "@/i18n/navigation";

import { CartSession } from "./cart-session";
import { ReviewPromptSession } from "./review-prompt-session";
import { Container } from "./container";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { getNavLinks } from "./nav-links";
import { UserSlot } from "./user-slot";

export async function Navbar() {
  const [links, t] = await Promise.all([getNavLinks(), getTranslations("Navigation")]);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <Container className="flex h-16 items-center gap-4">
        <MobileNav links={links} />
        <Link href="/" className="text-lg font-bold tracking-tight">
          KenBike
        </Link>

        <nav aria-label={t("mainNav")} className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <SearchBox className="ml-auto hidden max-w-xs flex-1 sm:block" />

        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          <ThemeToggle />
          <CartButton />
          <Suspense fallback={null}>
            <CartSession />
          </Suspense>
          <Suspense fallback={null}>
            <ReviewPromptSession />
          </Suspense>
          <LocaleSwitcher />
          {/* Reads the session per request, so it must be inside Suspense (Cache Components). */}
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <UserSlot />
          </Suspense>
        </div>
      </Container>
    </header>
  );
}
