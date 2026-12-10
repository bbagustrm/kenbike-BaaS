import {
  AlertTriangleIcon,
  ClockIcon,
  type LucideIcon,
  PackageIcon,
  TruckIcon,
  Undo2Icon,
} from "lucide-react";
import type { Metadata } from "next";
import type { Messages } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { Price } from "@/components/shared/price";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminPageHeader } from "@/features/admin";
import { SalesChart } from "@/features/admin/dashboard/components/sales-chart";
import { getDashboard } from "@/features/admin/dashboard/queries";
import { AdminOrderTable } from "@/features/admin/orders/components/admin-order-table";
import { listAdminOrders } from "@/features/admin/orders/queries";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format";

/** Order list filter each queue card links to (also its label key). */
type Queue = {
  status: keyof Messages["Admin"]["dashboard"]["queues"];
  icon: LucideIcon;
  value: number;
  urgent?: boolean;
};

/** pg_cron run states with a label; others (starting, sending…) show as-is. */
const CRON_STATUSES = ["succeeded", "failed", "running"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.dashboard");
  return { title: t("title") };
}

export default async function AdminHomePage() {
  const [d, recent, t, locale] = await Promise.all([
    getDashboard(),
    listAdminOrders({ page: 1 }),
    getTranslations("Admin.dashboard"),
    getLocale(),
  ]);

  const queues: Queue[] = [
    { status: "attention", icon: AlertTriangleIcon, value: d.attention, urgent: d.attention > 0 },
    { status: "refund", icon: Undo2Icon, value: d.refundPending, urgent: d.refundPending > 0 },
    { status: "processing", icon: PackageIcon, value: d.toShip },
    { status: "unpaid", icon: ClockIcon, value: d.pendingPayment },
    { status: "shipped", icon: TruckIcon, value: d.shipped },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t("title")} description={t("description")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>{t("revenueToday")}</CardDescription>
            <CardTitle className="text-2xl">
              <Price min={d.revenue.today} />
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {t("todaySummary", { paid: d.paidToday, created: d.ordersToday })}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{t("revenueWeek")}</CardDescription>
            <CardTitle className="text-2xl">
              <Price min={d.revenue.week} />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{t("revenueMonth")}</CardDescription>
            <CardTitle className="text-2xl">
              <Price min={d.revenue.month} />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{t("lowStock")}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{d.lowStock.length}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("lowStockHint")}</p>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {queues.map((q) => (
          <Link
            key={q.status}
            href={`/admin/orders?status=${q.status}`}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card
              className={
                q.urgent
                  ? "border-destructive/50 transition-colors hover:bg-muted/50"
                  : "transition-colors hover:bg-muted/50"
              }
            >
              <CardHeader>
                <CardDescription className="flex items-center gap-2">
                  <q.icon
                    className={q.urgent ? "size-4 text-destructive" : "size-4"}
                    aria-hidden="true"
                  />
                  {t(`queues.${q.status}`)}
                </CardDescription>
                <CardTitle className="text-3xl tabular-nums">{q.value}</CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <CardTitle>{t("dailyRevenue")}</CardTitle>
          </CardHeader>
          <CardContent>
            <SalesChart data={d.daily} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("lowStock")}</CardTitle>
          </CardHeader>
          <CardContent>
            {d.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("stockSafe")}</p>
            ) : (
              <ul className="divide-y text-sm">
                {d.lowStock.map((s) => (
                  <li key={s.sku} className="flex items-center justify-between gap-2 py-2">
                    <Link
                      href={`/admin/products/${s.product_id}`}
                      className="min-w-0 hover:underline"
                    >
                      <span className="block truncate">{s.product_name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{s.sku}</span>
                    </Link>
                    <span
                      className={
                        s.available === 0
                          ? "shrink-0 text-xs font-medium text-destructive"
                          : "shrink-0 text-xs tabular-nums"
                      }
                    >
                      {s.available === 0 ? t("soldOut") : t("remaining", { count: s.available })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("cron.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y text-sm">
            {d.cron.map((job) => {
              const failing = job.lastStatus === "failed" || job.failures24h > 0;
              const status = CRON_STATUSES.find((s) => s === job.lastStatus);
              return (
                <li
                  key={job.name}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <span className="font-mono text-xs">{job.name}</span>
                  <span className={failing ? "text-destructive" : "text-muted-foreground"}>
                    {!job.active
                      ? t("cron.inactive")
                      : job.lastRunAt
                        ? `${status ? t(`cron.status.${status}`) : (job.lastStatus ?? "—")} · ${formatDateTime(job.lastRunAt, locale)}`
                        : t("cron.neverRan")}
                    {job.failures24h > 0 && ` · ${t("cron.failures", { count: job.failures24h })}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("recentOrders")}</h2>
          <Link href="/admin/orders" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {t("viewAll")}
          </Link>
        </div>
        {recent.rows.length > 0 ? (
          <AdminOrderTable rows={recent.rows.slice(0, 5)} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("noOrders")}</p>
        )}
      </div>
    </div>
  );
}
