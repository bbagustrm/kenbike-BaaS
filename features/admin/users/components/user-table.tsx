"use client";

import { ShieldCheckIcon, ShieldOffIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";

import { setUserRole } from "../actions";
import type { AdminUser } from "../queries";

export function UserTable({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const t = useTranslations("Admin.users");
  const tAdmin = useTranslations("Admin");
  const locale = useLocale();
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table.user")}</TableHead>
            <TableHead>{t("role")}</TableHead>
            <TableHead className="text-right">{t("table.orders")}</TableHead>
            <TableHead>{t("table.registered")}</TableHead>
            <TableHead>{t("table.lastSignIn")}</TableHead>
            <TableHead className="w-40">
              <span className="sr-only">{tAdmin("actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => {
            const self = u.id === currentUserId;
            const isAdmin = u.role === "admin";
            return (
              <TableRow key={u.id}>
                <TableCell>
                  <p className="font-medium">
                    {u.fullName ?? "—"}
                    {self && <span className="text-muted-foreground"> {t("you")}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </TableCell>
                <TableCell>
                  <Badge variant={isAdmin ? "default" : "secondary"}>
                    {isAdmin ? t("roles.admin") : t("roles.customer")}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">{u.orderCount}</TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  {formatDate(u.createdAt, locale)}
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                  {u.lastSignInAt ? formatDate(u.lastSignInAt, locale) : "—"}
                </TableCell>
                <TableCell>
                  {isAdmin ? (
                    <ConfirmDialog
                      trigger={<Button variant="ghost" size="sm" />}
                      triggerLabel={
                        <>
                          <ShieldOffIcon />
                          {t("revoke")}
                        </>
                      }
                      title={self ? t("revokeSelfTitle") : t("revokeTitle", { email: u.email })}
                      description={self ? t("revokeSelfDescription") : t("revokeDescription")}
                      confirmLabel={t("revoke")}
                      destructive
                      onConfirm={() => setUserRole(u.id, "customer")}
                    />
                  ) : (
                    <ConfirmDialog
                      trigger={<Button variant="outline" size="sm" />}
                      triggerLabel={
                        <>
                          <ShieldCheckIcon />
                          {t("promote")}
                        </>
                      }
                      title={t("promoteTitle", { email: u.email })}
                      description={t("promoteDescription")}
                      confirmLabel={t("promote")}
                      onConfirm={() => setUserRole(u.id, "admin")}
                    />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
