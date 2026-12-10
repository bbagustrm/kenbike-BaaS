import { SearchIcon } from "lucide-react";
import Form from "next/form";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import type { InboxParams } from "../queries";
import { INBOX_FILTERS, INBOX_KINDS } from "../schemas";

/** Admin inbox filters (GET form → query string). */
export function InboxFilters({ params }: { params: InboxParams }) {
  const t = useTranslations("Admin.messages");
  const tAdmin = useTranslations("Admin");
  return (
    <Form action="/admin/messages" className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-48 flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          type="search"
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          defaultValue={params.q}
          className="pl-8"
        />
      </div>
      <NativeSelect name="status" defaultValue={params.filter} aria-label={tAdmin("status")}>
        {INBOX_FILTERS.map((value) => (
          <NativeSelectOption key={value} value={value}>
            {t(`filters.${value}`)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect name="kind" defaultValue={params.kind ?? ""} aria-label={t("kind")}>
        <NativeSelectOption value="">{t("allKinds")}</NativeSelectOption>
        {INBOX_KINDS.map((value) => (
          <NativeSelectOption key={value} value={value}>
            {t(`kinds.${value}`)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <Button type="submit">{tAdmin("apply")}</Button>
    </Form>
  );
}
