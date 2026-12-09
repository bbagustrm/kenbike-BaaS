"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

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
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { PhotoPicker } from "@/features/reviews/components/photo-picker";
import { StarInput } from "@/features/reviews/components/star-input";
import { MAX_REVIEW_LENGTH, MAX_REVIEW_PHOTOS } from "@/features/reviews/schemas";
import { uploadReviewPhotos } from "@/features/reviews/upload";

import { importReview } from "../actions";

/** Today (WIB) as YYYY-MM-DD, the date input's max. */
function todayWib(): string {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Manual review entry, e.g. moving reviews from Shopee (name, stars, text, photos, date). */
export function ImportReviewDialog({
  products,
  adminId,
}: {
  products: { id: string; name: string }[];
  adminId: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [photos, setPhotos] = useState<File[]>([]);
  const [pending, startTransition] = useTransition();

  function reset() {
    setRating(0);
    setPhotos([]);
  }

  const tForm = useTranslations("ReviewForm");

  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    if (rating === 0) return void toast.error("Pilih bintang dulu.");
    startTransition(async () => {
      const upload = await uploadReviewPhotos(photos, adminId);
      if (!upload.ok) {
        const key = upload.error === "tooLarge" ? "fileTooLarge" : "uploadFailed";
        return void toast.error(tForm(key, { name: upload.name }));
      }

      const result = await importReview({
        productId: String(data.get("productId") ?? ""),
        reviewerName: String(data.get("reviewerName") ?? ""),
        rating,
        body: String(data.get("body") ?? ""),
        date: String(data.get("date") ?? "") || undefined,
        variantLabel: String(data.get("variantLabel") ?? ""),
        photoPaths: upload.paths,
      });
      if (result.status === "error") return void toast.error(result.message);
      toast.success(result.message);
      reset();
      // Keep the form open (product and date kept) for fast consecutive imports.
      form.querySelector<HTMLInputElement>("[name=reviewerName]")!.value = "";
      form.querySelector<HTMLTextAreaElement>("[name=body]")!.value = "";
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button />}>
        <PlusIcon />
        Tambah ulasan
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit(event.currentTarget);
          }}
        >
          <DialogHeader>
            <DialogTitle>Tambah ulasan manual</DialogTitle>
            <DialogDescription>
              Untuk memindahkan ulasan dari marketplace (mis. Shopee). Tampil sama seperti ulasan
              pembeli dan ikut dihitung di rating produk.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor={`${id}-product`}>Produk</FieldLabel>
              <NativeSelect id={`${id}-product`} name="productId" required defaultValue="">
                <NativeSelectOption value="" disabled>
                  Pilih produk…
                </NativeSelectOption>
                {products.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${id}-name`}>Nama pengulas</FieldLabel>
                <Input id={`${id}-name`} name="reviewerName" required maxLength={100} />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${id}-date`}>Tanggal ulasan</FieldLabel>
                <Input id={`${id}-date`} name="date" type="date" max={todayWib()} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor={`${id}-variant`}>Varian (opsional)</FieldLabel>
              <Input
                id={`${id}-variant`}
                name="variantLabel"
                maxLength={300}
                placeholder="mis. Ukuran 50 · Hitam"
              />
            </Field>
            <div className="space-y-1">
              <p className="text-sm font-medium">Bintang</p>
              <StarInput value={rating} onChange={setRating} disabled={pending} />
            </div>
            <Field>
              <FieldLabel htmlFor={`${id}-body`}>Teks ulasan (opsional)</FieldLabel>
              <Textarea id={`${id}-body`} name="body" rows={3} maxLength={MAX_REVIEW_LENGTH} />
            </Field>
            <div className="space-y-2">
              <p className="text-sm font-medium">Foto (opsional, maks. {MAX_REVIEW_PHOTOS})</p>
              <PhotoPicker photos={photos} onChange={setPhotos} disabled={pending} />
              <FieldDescription>Foto dikompres otomatis sebelum diunggah.</FieldDescription>
            </div>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={pending || rating === 0}>
              {pending && <Spinner />}
              Simpan ulasan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
