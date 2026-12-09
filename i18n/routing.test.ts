import { describe, expect, it } from "vitest";

import { isLocale, localeFromPathname, stripLocalePrefix } from "./routing";

describe("localeFromPathname", () => {
  it.each([
    ["/en", "en"],
    ["/en/products", "en"],
    ["/id/products", "id"],
  ])("%s → %s", (pathname, locale) => {
    expect(localeFromPathname(pathname)).toBe(locale);
  });

  it.each(["/", "/products", "/entry", "/eng/x", "/EN"])("%s tanpa locale", (pathname) => {
    expect(localeFromPathname(pathname)).toBeUndefined();
  });
});

describe("stripLocalePrefix", () => {
  it.each([
    ["/en", "/"],
    ["/en/products/sepeda-x", "/products/sepeda-x"],
    ["/products", "/products"],
    ["/", "/"],
    ["/entry", "/entry"],
  ])("%s → %s", (pathname, stripped) => {
    expect(stripLocalePrefix(pathname)).toBe(stripped);
  });
});

describe("isLocale", () => {
  it("hanya locale yang didukung", () => {
    expect(isLocale("id")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
