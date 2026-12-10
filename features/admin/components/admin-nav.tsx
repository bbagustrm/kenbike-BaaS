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
import { type Messages, useTranslations } from "next-intl";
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
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type NavText = Messages["Admin"]["nav"];
type BadgeKind = "messages" | "comments";
/** `label` is a key of Admin.nav.items / Admin.nav.groups. */
type NavLink = { href: string; label: keyof NavText["items"]; icon: LucideIcon; badge?: BadgeKind };
type NavGroup = { label: keyof NavText["groups"]; icon: LucideIcon; items: NavLink[] };

const DASHBOARD = { href: "/admin", icon: LayoutDashboardIcon };

/** Two levels: groups that expand into their pages. */
const GROUPS: NavGroup[] = [
  {
    label: "sales",
    icon: ShoppingBagIcon,
    items: [
      { href: "/admin/orders", label: "orders", icon: ReceiptTextIcon },
      { href: "/admin/messages", label: "messages", icon: MessagesSquareIcon, badge: "messages" },
    ],
  },
  {
    label: "catalog",
    icon: TagsIcon,
    items: [
      { href: "/admin/products", label: "products", icon: PackageIcon },
      { href: "/admin/categories", label: "categories", icon: FolderTreeIcon },
    ],
  },
  {
    label: "feedback",
    icon: StarIcon,
    items: [
      { href: "/admin/reviews", label: "reviews", icon: StarIcon },
      {
        href: "/admin/comments",
        label: "comments",
        icon: MessageCircleQuestionIcon,
        badge: "comments",
      },
    ],
  },
  {
    label: "settings",
    icon: SlidersHorizontalIcon,
    items: [
      { href: "/admin/users", label: "users", icon: UsersIcon },
      { href: "/admin/settings", label: "settings", icon: SettingsIcon },
    ],
  },
];

export function AdminSidebar() {
  const t = useTranslations("Admin.nav");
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
              tooltip={t("viewStore")}
              variant="outline"
            >
              <StoreIcon />
              <span>{t("viewStore")}</span>
              <ExternalLinkIcon className="ml-auto group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("manage")}</SidebarGroupLabel>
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
  const t = useTranslations("Admin.nav");
  const isActive = (href: string) =>
    pathname !== null &&
    (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={<Link href={DASHBOARD.href} />}
          isActive={isActive(DASHBOARD.href)}
          tooltip={t("dashboard")}
        >
          <DASHBOARD.icon />
          <span>{t("dashboard")}</span>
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
  const t = useTranslations("Admin.nav");
  const label = t(`groups.${group.label}`);
  const { state, setOpen: setSidebarOpen } = useSidebar();
  const [open, setOpen] = useState(defaultOpen);
  const groupActive = group.items.some((i) => isActive(i.href));
  // Badges move to the group row while it is closed, so unread counts stay visible.
  const showChildren = open && state === "expanded";
  const badges = group.items.filter((i) => i.badge);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={label}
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
        <span>{label}</span>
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
                <span>{t(`items.${item.label}`)}</span>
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
