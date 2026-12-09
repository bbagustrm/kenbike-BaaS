import { UserIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import { UserMenu } from "@/features/auth";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Navbar user slot. Reads the session (cookies), so it renders inside <Suspense>
 * to keep the rest of the page in the static shell.
 */
export async function UserSlot() {
  const user = await getCurrentUser();

  if (!user) {
    const t = await getTranslations("Navigation");
    return (
      <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <UserIcon />
        {t("signIn")}
      </Link>
    );
  }

  return (
    <UserMenu
      name={user.fullName}
      email={user.email}
      avatarUrl={user.avatarUrl}
      isAdmin={user.role === "admin"}
    />
  );
}
