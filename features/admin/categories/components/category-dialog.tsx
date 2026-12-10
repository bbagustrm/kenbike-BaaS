"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { type ActionState, initialActionState } from "@/lib/action-state";
import { slugify } from "@/lib/slug";

import { saveCategory } from "../actions";
import type { AdminCategory } from "../queries";

type CategoryDialogProps = {
  category?: AdminCategory;
  /** Parent candidates: top-level categories other than this one. */
  parents: Pick<AdminCategory, "id" | "name">[];
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
};

export function CategoryDialog({ category, parents, trigger, triggerLabel }: CategoryDialogProps) {
  const t = useTranslations("Admin.categories");
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? t("edit") : t("add")}</DialogTitle>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>
        </DialogHeader>
        {/* Remounted on every open so the form state starts clean. */}
        {open && (
          <CategoryForm category={category} parents={parents} onSaved={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  category,
  parents,
  onSaved,
}: Pick<CategoryDialogProps, "category" | "parents"> & { onSaved: () => void }) {
  const t = useTranslations("Admin.categories");
  const tAdmin = useTranslations("Admin");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    saveCategory,
    initialActionState,
  );
  const [name, setName] = useState(state.values?.name ?? category?.name ?? "");
  const [slug, setSlug] = useState(state.values?.slug ?? category?.slug ?? "");
  // The slug follows the name until the admin edits it.
  const [slugTouched, setSlugTouched] = useState(Boolean(category));

  const handleSuccess = useEffectEvent((message?: string) => {
    toast.success(message);
    onSaved();
  });
  useEffect(() => {
    if (state.status === "success") handleSuccess(state.message);
  }, [state]);

  return (
    <form action={action} noValidate>
      <FieldGroup>
        <FormAlert
          state={state.status === "error" && !state.fieldErrors ? state : initialActionState}
        />
        {category && <input type="hidden" name="id" value={category.id} />}
        <FormField
          name="name"
          label={t("name")}
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          errors={state.fieldErrors?.name}
        />
        <FormField
          name="slug"
          label={t("slug")}
          description={t("slugHint")}
          required
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value);
          }}
          errors={state.fieldErrors?.slug}
        />
        <Field data-invalid={state.fieldErrors?.parentId ? true : undefined}>
          <FieldLabel htmlFor="parentId">{t("parent")}</FieldLabel>
          <NativeSelect
            id="parentId"
            name="parentId"
            defaultValue={state.values?.parentId ?? category?.parentId ?? ""}
          >
            <NativeSelectOption value="">{t("noParent")}</NativeSelectOption>
            {parents.map((p) => (
              <NativeSelectOption key={p.id} value={p.id}>
                {p.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError>{state.fieldErrors?.parentId?.[0]}</FieldError>
        </Field>
        <FormField
          name="sortOrder"
          label={t("sortOrder")}
          type="number"
          min={0}
          defaultValue={state.values?.sortOrder ?? String(category?.sortOrder ?? 0)}
          description={t("sortOrderHint")}
          errors={state.fieldErrors?.sortOrder}
        />
        <Field orientation="horizontal">
          <Switch
            id="showInNav"
            name="showInNav"
            defaultChecked={
              state.values ? state.values.showInNav === "on" : (category?.showInNav ?? false)
            }
          />
          <FieldContent>
            <FieldLabel htmlFor="showInNav">{t("showInNav")}</FieldLabel>
            <FieldDescription>{t("showInNavHint")}</FieldDescription>
          </FieldContent>
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {tAdmin("save")}
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}
