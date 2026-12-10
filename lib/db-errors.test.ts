import { describe, expect, it } from "vitest";

import messages from "@/messages/id.json";

import { dbErrorKey } from "./db-errors";

describe("dbErrorKey", () => {
  it("memetakan pelanggaran unique berdasarkan nama constraint", () => {
    expect(
      dbErrorKey({
        code: "23505",
        message: 'duplicate key value violates unique constraint "product_variants_sku_key"',
      }),
    ).toBe("product_variants_sku_key");
    expect(dbErrorKey({ code: "23505", message: 'unique constraint "other_key"' })).toBe(
      "unique_violation",
    );
  });

  it("memetakan foreign key restrict", () => {
    expect(dbErrorKey({ code: "23503", message: "update or delete on table" })).toBe(
      "foreign_key_violation",
    );
  });

  it("memetakan stok negatif", () => {
    expect(
      dbErrorKey({
        code: "23514",
        message: 'violates check constraint "product_variants_quantity_check"',
      }),
    ).toBe("negative_stock");
  });

  it("memetakan exception dari RPC", () => {
    expect(dbErrorKey({ code: "23505", message: "duplicate_variant_combination" })).toBe(
      "duplicate_variant_combination",
    );
    expect(dbErrorKey({ code: "22023", message: "variant_options_mismatch: detail" })).toBe(
      "variant_options_mismatch",
    );
    expect(dbErrorKey({ code: "42501", message: "permission denied" })).toBe("forbidden");
  });

  it("tidak membocorkan pesan asli yang tidak dikenal", () => {
    expect(dbErrorKey({ code: "XX000", message: "internal: relation foo" })).toBeNull();
  });

  it("setiap pesan db bisa dihasilkan", () => {
    const generic = [
      "unique_violation",
      "foreign_key_violation",
      "negative_stock",
      "check_violation",
    ];
    for (const key of Object.keys(messages.ServerError.db)) {
      if (generic.includes(key)) continue;
      expect([dbErrorKey({ message: key }), dbErrorKey({ code: "23505", message: key })]).toContain(
        key,
      );
    }
  });
});
