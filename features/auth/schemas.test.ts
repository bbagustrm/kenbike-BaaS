import { describe, expect, it } from "vitest";

import { validationT } from "@/i18n/testing";

import { PASSWORD_RULES, registerSchema, resetPasswordSchema } from "./schemas";

const register = (password: string, confirmPassword = password) =>
  registerSchema(validationT).safeParse({
    fullName: "Budi",
    email: "budi@test.local",
    password,
    confirmPassword,
  });

describe("password rules", () => {
  it("accepts 8+ characters with a letter and a digit", () => {
    expect(register("sepeda123").success).toBe(true);
    expect(
      resetPasswordSchema(validationT).safeParse({
        password: "Ábcdefg1",
        confirmPassword: "Ábcdefg1",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["too short", "abc12"],
    ["no digit", "sepedaku"],
    ["no letter", "12345678"],
  ])("rejects a password with %s", (_, password) => {
    expect(register(password).success).toBe(false);
  });

  it("rejects a mismatched confirmation", () => {
    const result = register("sepeda123", "sepeda124");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });

  it("checklist matches the schema", () => {
    for (const password of ["sepeda123", "abc12", "sepedaku", "12345678"]) {
      const allRulesPass = PASSWORD_RULES.every((rule) => rule.test(password));
      expect(allRulesPass).toBe(register(password).success);
    }
  });
});
