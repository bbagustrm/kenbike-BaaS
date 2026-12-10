import { ChevronLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

/** Admin page title with an optional back button and a right-side actions slot. */
export function AdminPageHeader({
  title,
  description,
  actions,
  backHref,
  backLabel,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  const t = useTranslations("Admin");
  const back = backLabel ?? t("back");
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-start gap-2">
        {backHref && (
          <Link
            href={backHref}
            aria-label={back}
            title={back}
            className={buttonVariants({
              variant: "ghost",
              size: "icon",
              className: "mt-0.5 -ml-2",
            })}
          >
            <ChevronLeftIcon />
          </Link>
        )}
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
