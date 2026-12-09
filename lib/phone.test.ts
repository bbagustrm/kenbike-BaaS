import { describe, expect, it } from "vitest";

import { validationT } from "@/i18n/testing";

import { phoneSchema, requiredPhoneSchema } from "./phone";

describe("phoneSchema", () => {
  it.each([
    ["0812-3456-7890", "081234567890"],
    ["+62 812 3456 7890", "+6281234567890"],
    ["(021) 555.1234", "0215551234"],
  ])("menormalkan %s", (input, expected) => {
    expect(phoneSchema(validationT).parse(input)).toBe(expected);
  });

  it("mengubah string kosong menjadi null", () => {
    expect(phoneSchema(validationT).parse("  ")).toBeNull();
  });

  it.each(["123", "08abc", "+62 812 3456 7890 1234 5"])("menolak %s", (input) => {
    expect(phoneSchema(validationT).safeParse(input).success).toBe(false);
  });
});

describe("requiredPhoneSchema", () => {
  it("wajib diisi dan dinormalkan", () => {
    expect(requiredPhoneSchema(validationT).parse("0812 3456 7890")).toBe("081234567890");
    expect(requiredPhoneSchema(validationT).safeParse(" ").success).toBe(false);
    expect(requiredPhoneSchema(validationT).safeParse("123").success).toBe(false);
  });
});
