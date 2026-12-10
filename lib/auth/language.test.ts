import { describe, expect, it } from "vitest";

import { accountLanguage } from "./language";

describe("accountLanguage", () => {
  it("memakai bahasa yang tersimpan di user_metadata", () => {
    expect(accountLanguage({ language: "en" })).toBe("en");
    expect(accountLanguage({ language: "id", full_name: "Budi" })).toBe("id");
  });

  it("default Indonesia bila belum pernah diisi atau nilainya tidak dikenal", () => {
    expect(accountLanguage(undefined)).toBe("id");
    expect(accountLanguage({})).toBe("id");
    expect(accountLanguage({ language: "fr" })).toBe("id");
    // Google's own claim lives under `locale` and must not count.
    expect(accountLanguage({ locale: "en" })).toBe("id");
  });
});
