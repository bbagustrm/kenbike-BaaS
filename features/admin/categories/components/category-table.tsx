"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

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

import { deleteCategory } from "../actions";
import { CategoryDialog } from "./category-dialog";
import type { AdminCategory } from "../queries";

export function AddCategoryButton({ parents }: { parents: Pick<AdminCategory, "id" | "name">[] }) {
  const t = useTranslations("Admin.categories");
  return (
    <CategoryDialog
      parents={parents}
      trigger={<Button />}
      triggerLabel={
        <>
          <PlusIcon />
          {t("add")}
        </>
      }
    />
  );
}

export function CategoryTable({ rows }: { rows: (AdminCategory & { depth: number })[] }) {
  const t = useTranslations("Admin.categories");
  const tAdmin = useTranslations("Admin");
  const roots = rows.filter((r) => r.depth === 0);

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("columns.name")}</TableHead>
            <TableHead>{t("columns.slug")}</TableHead>
            <TableHead className="text-right">{t("columns.products")}</TableHead>
            <TableHead className="text-right">{t("columns.sortOrder")}</TableHead>
            <TableHead>{t("columns.navbar")}</TableHead>
            <TableHead className="w-24">
              <span className="sr-only">{tAdmin("actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className={row.depth ? "pl-8" : "font-medium"}>
                {row.depth > 0 && <span className="mr-1 text-muted-foreground">↳</span>}
                {row.name}
              </TableCell>
              <TableCell>
                <Badge variant="secondary" className="font-mono">
                  {row.slug}
                </Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">{row.productCount}</TableCell>
              <TableCell className="text-right tabular-nums">{row.sortOrder}</TableCell>
              <TableCell>
                {row.showInNav ? (
                  <Badge>{t("shown")}</Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <CategoryDialog
                    category={row}
                    parents={roots.filter((r) => r.id !== row.id)}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("editLabel", { name: row.name })}
                      />
                    }
                    triggerLabel={<PencilIcon />}
                  />
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("deleteLabel", { name: row.name })}
                      />
                    }
                    triggerLabel={<Trash2Icon />}
                    title={t("deleteTitle", { name: row.name })}
                    description={t("deleteDescription")}
                    confirmLabel={tAdmin("delete")}
                    destructive
                    onConfirm={() => deleteCategory(row.id)}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
