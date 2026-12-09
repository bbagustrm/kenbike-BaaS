"use client";

import {
  ChevronRightIcon,
  ExternalLinkIcon,
  FolderTreeIcon,
  LayoutDashboardIcon,
  MessageCircleQuestionIcon,
  MessagesSquareIcon,
  PackageIcon,
  ReceiptTextIcon,
  SettingsIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
  StarIcon,
  StoreIcon,
  TagsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { UnansweredCommentsBadge } from "@/features/admin/comments/components/unanswered-badge";
import { UnreadBadge } from "@/features/chat/components/unread-badge";
import { cn } from "@/lib/utils";

type BadgeKind = "messages" | "comments";
type NavLink = { href: string; label: string; icon: LucideIcon; badge?: BadgeKind };
type NavGroup = { label: string; icon: LucideIcon; items: NavLink[] };

const DASHBOARD: NavLink = { href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon };

/** Two levels: groups that expand into their pages. */
const GROUPS: NavGroup[] = [
  {
    label: "Penjualan",
    icon: ShoppingBagIcon,
    items: [
      { href: "/admin/orders", label: "Pesanan", icon: ReceiptTextIcon },
      { href: "/admin/messages", label: "Pesan", icon: MessagesSquareIcon, badge: "messages" },
    ],
  },
  {
    label: "Katalog",
    icon: TagsIcon,
    items: [
      { href: "/admin/products", label: "Produk", icon: PackageIcon },
      { href: "/admin/categories", label: "Kategori", icon: FolderTreeIcon },
    ],
  },
  {
    label: "Ulasan & tanya-jawab",
    icon: StarIcon,
    items: [
      { href: "/admin/reviews", label: "Ulasan", icon: StarIcon },
      {
        href: "/admin/comments",
        label: "Komentar",
        icon: MessageCircleQuestionIcon,
        badge: "comments",
      },
    ],
  },
  {
    label: "Pengaturan",
    icon: SlidersHorizontalIcon,
    items: [
      { href: "/admin/users", label: "Pengguna", icon: UsersIcon },
      { href: "/admin/settings", label: "Pengaturan toko", icon: SettingsIcon },
    ],
  },
];

export function AdminSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu className="gap-3">
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/admin" />} tooltip="KenBike Admin">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                K
              </span>
              {/* Only the "K" logo shows when the sidebar is collapsed. */}
              <span className="truncate font-semibold group-data-[collapsible=icon]:hidden">
                KenBike Admin
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/" target="_blank" />}
              tooltip="Lihat toko"
              variant="outline"
            >
              <StoreIcon />
              <span>Lihat toko</span>
              <ExternalLinkIcon className="ml-auto group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Kelola</SidebarGroupLabel>
          <SidebarGroupContent>
            {/* usePathname() is request data on dynamic routes, hence Suspense; the fallback
                is the same menu without the active highlight (static shell). */}
            <Suspense fallback={<NavItems pathname={null} />}>
              <ActiveNavItems />
            </Suspense>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

function ActiveNavItems() {
  return <NavItems pathname={usePathname()} />;
}

function NavItems({ pathname }: { pathname: string | null }) {
  const isActive = (href: string) =>
    pathname !== null &&
    (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={<Link href={DASHBOARD.href} />}
          isActive={isActive(DASHBOARD.href)}
          tooltip={DASHBOARD.label}
        >
          <DASHBOARD.icon />
          <span>{DASHBOARD.label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      {GROUPS.map((group) => (
        <NavGroupItem
          key={group.label}
          group={group}
          isActive={isActive}
          // The fallback (no pathname) renders before hydration; start open there too.
          defaultOpen={pathname === null || group.items.some((i) => isActive(i.href))}
        />
      ))}
    </SidebarMenu>
  );
}

function NavGroupItem({
  group,
  isActive,
  defaultOpen,
}: {
  group: NavGroup;
  isActive: (href: string) => boolean;
  defaultOpen: boolean;
}) {
  const { state, setOpen: setSidebarOpen } = useSidebar();
  const [open, setOpen] = useState(defaultOpen);
  const groupActive = group.items.some((i) => isActive(i.href));
  // Badges move to the group row while it is closed, so unread counts stay visible.
  const showChildren = open && state === "expanded";
  const badges = group.items.filter((i) => i.badge);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={group.label}
        isActive={groupActive && !showChildren}
        aria-expanded={showChildren}
        onClick={() => {
          if (state === "collapsed") {
            setSidebarOpen(true);
            setOpen(true);
          } else {
            setOpen((v) => !v);
          }
        }}
      >
        <group.icon />
        <span>{group.label}</span>
        <ChevronRightIcon
          className={cn("ml-auto transition-transform", showChildren && "rotate-90")}
          aria-hidden="true"
        />
      </SidebarMenuButton>
      {!showChildren &&
        badges.map((i) => (
          <SidebarMenuBadge key={i.href} className="right-7">
            <NavBadge kind={i.badge!} />
          </SidebarMenuBadge>
        ))}
      {showChildren && (
        <SidebarMenuSub>
          {group.items.map((item) => (
            <SidebarMenuSubItem key={item.href}>
              <SidebarMenuSubButton
                render={<Link href={item.href} />}
                isActive={isActive(item.href)}
              >
                <item.icon />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="ml-auto">
                    <NavBadge kind={item.badge} />
                  </span>
                )}
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

function NavBadge({ kind }: { kind: BadgeKind }) {
  return kind === "messages" ? <UnreadBadge live /> : <UnansweredCommentsBadge />;
}
