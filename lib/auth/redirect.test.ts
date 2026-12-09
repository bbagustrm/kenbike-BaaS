import { describe, expect, it } from "vitest";

import { loginErrorPath, safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it.each(["/", "/account", "/checkout?step=2", "/products/sepeda-x#ulasan"])(
    "menerima path internal %s",
    (path) => {
      expect(safeNextPath(path)).toBe(path);
    },
  );

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "account",
    "/\taccount",
    "",
    undefined,
    null,
    42,
  ])("menolak %s", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });

  it("memakai fallback yang diberikan", () => {
    expect(safeNextPath("https://evil.com", "/account")).toBe("/account");
  });
});

describe("loginErrorPath", () => {
  it("memakai bahasa dari next", () => {
    expect(loginErrorPath("/en/account")).toBe("/en/login?error=link");
    expect(loginErrorPath("/en")).toBe("/en/login?error=link");
  });

  it("bahasa Indonesia tanpa prefix", () => {
    expect(loginErrorPath("/account")).toBe("/login?error=link");
    expect(loginErrorPath("/")).toBe("/login?error=link");
    expect(loginErrorPath("/entry")).toBe("/login?error=link");
  });
});
