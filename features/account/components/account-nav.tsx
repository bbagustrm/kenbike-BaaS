"use client";

import { MapPinIcon, MessagesSquareIcon, PackageIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { UnreadBadge } from "@/features/chat/components/unread-badge";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/account/orders", label: "Pesanan", icon: PackageIcon },
  { href: "/account/messages", label: "Pesan", icon: MessagesSquareIcon, badge: true },
  { href: "/account", label: "Profil", icon: UserIcon },
  { href: "/account/addresses", label: "Alamat", icon: MapPinIcon },
] as const;

export function AccountNav() {
  // usePathname() is request data on dynamic routes, hence Suspense; the fallback
  // is the same menu without the active highlight (static shell).
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <ActiveNavLinks />
    </Suspense>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Menu akun"
      className="flex gap-1 overflow-x-auto border-b md:flex-col md:overflow-visible md:border-b-0"
    >
      {ITEMS.map((item) => {
        // /account/orders/<number> still highlights the Orders tab.
        const active =
          pathname !== null &&
          (item.href === "/account" ? pathname === item.href : pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors md:mb-0 md:rounded-md md:border-b-0",
              active
                ? "border-primary text-foreground md:bg-muted"
                : "border-transparent text-muted-foreground hover:text-foreground md:hover:bg-muted/50",
            )}
          >
            <item.icon className="size-4" aria-hidden="true" />
            {item.label}
            {"badge" in item && <UnreadBadge live />}
          </Link>
        );
      })}
    </nav>
  );
}
