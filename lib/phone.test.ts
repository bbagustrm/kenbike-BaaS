import { describe, expect, it } from "vitest";

import { validationT } from "@/i18n/testing";

import { requiredPhoneSchema } from "./phone";

describe("requiredPhoneSchema", () => {
  it.each([
    ["0812-3456-7890", "081234567890"],
    ["+62 812 3456 7890", "+6281234567890"],
    ["(021) 555.1234", "0215551234"],
  ])("menormalkan %s", (input, expected) => {
    expect(requiredPhoneSchema(validationT).parse(input)).toBe(expected);
  });

  it("wajib diisi", () => {
    expect(requiredPhoneSchema(validationT).safeParse(" ").success).toBe(false);
  });

  it.each(["123", "08abc", "+62 812 3456 7890 1234 5"])("menolak %s", (input) => {
    expect(requiredPhoneSchema(validationT).safeParse(input).success).toBe(false);
  });
});
