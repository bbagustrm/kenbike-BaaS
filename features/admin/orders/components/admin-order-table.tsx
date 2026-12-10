import { useLocale, useTranslations } from "next-intl";

import { Price } from "@/components/shared/price";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/features/orders";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "@/lib/format";
import { orderDisplayStatus } from "@/lib/order-status";

import type { AdminOrderRow } from "../queries";

export function AdminOrderTable({ rows }: { rows: AdminOrderRow[] }) {
  const t = useTranslations("Admin.orders");
  const tAdmin = useTranslations("Admin");
  const locale = useLocale();
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table.orderNumber")}</TableHead>
            <TableHead>{t("table.customer")}</TableHead>
            <TableHead className="text-right">{t("table.total")}</TableHead>
            <TableHead>{tAdmin("status")}</TableHead>
            <TableHead>{t("table.courier")}</TableHead>
            <TableHead>{t("table.created")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Link
                  href={`/admin/orders/${row.orderNumber}`}
                  className="font-mono text-sm font-medium hover:underline"
                >
                  {row.orderNumber}
                </Link>
                {row.attentionReason && (
                  <Badge variant="destructive" className="ml-2">
                    {t(`attention.${row.attentionReason}.label`)}
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-sm">{row.customerName}</TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <Price min={row.total} className="text-sm font-normal" />
              </TableCell>
              <TableCell>
                <StatusBadge {...orderDisplayStatus(row.paymentStatus, row.shippingStatus)} />
              </TableCell>
              <TableCell className="text-sm whitespace-nowrap">{row.courier}</TableCell>
              <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                {formatDateTime(row.createdAt, locale)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
