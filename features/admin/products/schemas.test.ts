import { describe, expect, it } from "vitest";

import {
  type ProductFormValues,
  productFormSchema,
  stockAdjustments,
  toRpcPayload,
} from "./schemas";

const valid: ProductFormValues = {
  name: "Jersey Uji",
  nameEn: "",
  slug: "jersey-uji",
  categoryId: "11111111-2222-4333-8444-555555555555",
  descriptionDoc: null,
  descriptionDocEn: null,
  isActive: true,
  isPreorder: false,
  preorderDays: null,
  weightGram: 200,
  lengthCm: 30,
  widthCm: 20,
  heightCm: 3,
  options: [{ name: "Ukuran", values: ["M", "L"] }],
  variants: [
    {
      id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      options: { Ukuran: "M" },
      sku: "KB-JU-M",
      price: 300000,
      stock: 5,
      stockOriginal: 3,
      isActive: true,
    },
    { options: { Ukuran: "L" }, sku: "KB-JU-L", price: 300000, stock: 4, isActive: true },
  ],
};

describe("productFormSchema", () => {
  it("menerima data valid", () => {
    expect(productFormSchema.safeParse(valid).success).toBe(true);
  });

  it("nama English opsional, maksimal 200 karakter", () => {
    expect(productFormSchema.safeParse({ ...valid, nameEn: "Test Jersey" }).success).toBe(true);
    expect(productFormSchema.safeParse({ ...valid, nameEn: "x".repeat(201) }).success).toBe(false);
  });

  it("menolak SKU ganda (tanpa memedulikan huruf besar)", () => {
    const result = productFormSchema.safeParse({
      ...valid,
      variants: [valid.variants[0], { ...valid.variants[1], sku: "kb-ju-m" }],
    });
    expect(result.success).toBe(false);
  });

  it("menolak bila semua varian nonaktif", () => {
    const result = productFormSchema.safeParse({
      ...valid,
      variants: valid.variants.map((v) => ({ ...v, isActive: false })),
    });
    expect(result.success).toBe(false);
  });

  it("menolak harga kosong (NaN dari input angka)", () => {
    const result = productFormSchema.safeParse({
      ...valid,
      variants: [{ ...valid.variants[0], price: Number.NaN }],
    });
    expect(result.success).toBe(false);
  });
});

describe("toRpcPayload", () => {
  it("varian lama membawa id, varian baru membawa initial_stock", () => {
    const payload = toRpcPayload(valid);
    expect(payload.variants[0]).toMatchObject({ id: valid.variants[0]!.id, sku: "KB-JU-M" });
    expect(payload.variants[0]).not.toHaveProperty("initial_stock");
    expect(payload.variants[1]).toMatchObject({ initial_stock: 4, options: { Ukuran: "L" } });
    expect(payload.variants[1]).not.toHaveProperty("id");
    expect(payload.description).toBeNull();
    expect(payload.description_doc).toBeNull();
  });

  it("deskripsi rich text dibersihkan & menghasilkan teks polos", () => {
    const payload = toRpcPayload({
      ...valid,
      descriptionDoc: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Frame alloy ringan" }] },
          { type: "script", content: [{ type: "text", text: "alert(1)" }] },
        ],
      },
    });
    expect(payload.description).toBe("Frame alloy ringan");
    expect((payload.description_doc as { content: unknown[] }).content).toHaveLength(1);
  });

  it("versi English kosong dikirim sebagai null", () => {
    const payload = toRpcPayload({ ...valid, nameEn: "" });
    expect(payload.name_en).toBeNull();
    expect(payload.description_en).toBeNull();
    expect(payload.description_doc_en).toBeNull();
  });

  it("versi English disimpan terpisah dari versi Indonesia", () => {
    const payload = toRpcPayload({
      ...valid,
      nameEn: "Test Jersey",
      descriptionDocEn: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Lightweight alloy frame" }] },
        ],
      },
    });
    expect(payload.name).toBe("Jersey Uji");
    expect(payload.name_en).toBe("Test Jersey");
    expect(payload.description).toBeNull();
    expect(payload.description_en).toBe("Lightweight alloy frame");
    expect((payload.description_doc_en as { content: unknown[] }).content).toHaveLength(1);
  });
});

describe("pre-order", () => {
  it("wajib mengisi estimasi hari bila pre-order aktif", () => {
    expect(
      productFormSchema.safeParse({ ...valid, isPreorder: true, preorderDays: null }).success,
    ).toBe(false);
    expect(
      productFormSchema.safeParse({ ...valid, isPreorder: true, preorderDays: 14 }).success,
    ).toBe(true);
  });

  it("estimasi hari dikosongkan di payload bila pre-order mati", () => {
    expect(
      toRpcPayload({ ...valid, isPreorder: false, preorderDays: 14 }).preorder_days,
    ).toBeNull();
    expect(toRpcPayload({ ...valid, isPreorder: true, preorderDays: 14 })).toMatchObject({
      is_preorder: true,
      preorder_days: 14,
    });
  });
});

describe("ukuran paket & stok", () => {
  it("ukuran paket produk diterapkan ke semua varian", () => {
    const payload = toRpcPayload(valid);
    for (const v of payload.variants) {
      expect(v).toMatchObject({ weight_gram: 200, length_cm: 30, width_cm: 20, height_cm: 3 });
    }
  });

  it("perubahan stok varian lama menjadi delta, varian baru tidak", () => {
    expect(stockAdjustments(valid)).toEqual([{ variantId: valid.variants[0]!.id, delta: 2 }]);
    expect(stockAdjustments({ ...valid, variants: [{ ...valid.variants[0]!, stock: 3 }] })).toEqual(
      [],
    );
  });
});
