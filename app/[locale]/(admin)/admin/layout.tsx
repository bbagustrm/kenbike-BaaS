import type { Metadata } from "next";
import { Suspense } from "react";

import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { UserSlot } from "@/components/layout/user-slot";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminContentSkeleton, AdminSidebar } from "@/features/admin";
import { ClientMessages } from "@/i18n/client-messages";
import { requireAdmin } from "@/lib/auth/session";

// Pages set their own title; "Admin" reads the same in both languages.
export const metadata: Metadata = {
  title: { template: "%s · Admin · KenBike", default: "Admin · KenBike" },
};

/**
 * Static admin shell (sidebar + header); page content renders only after
 * requireAdmin() passes. Non-admins get a 404; guests are sent to /login by proxy.ts.
 */
export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    // One namespace for the whole admin area: the layout stays mounted between admin
    // pages, so it ships once. The rest are shop components reused by admin pages
    // (area picker, chat, invoice, refunds).
    <ClientMessages
      namespaces={["Admin", "Address", "Chat", "Orders", "Refunds", "ReviewForm", "Validation"]}
    >
      <SidebarProvider>
        <AdminSidebar />
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
              <LocaleSwitcher />
              <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
                <UserSlot />
              </Suspense>
            </div>
          </header>
          <div className="flex-1 p-4 sm:p-6">
            <Suspense fallback={<AdminContentSkeleton />}>
              <AdminGate>{children}</AdminGate>
            </Suspense>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ClientMessages>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
