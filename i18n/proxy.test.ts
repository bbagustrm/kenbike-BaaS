import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { isPagePath, preferredLocaleRedirect, routeLocale } from "./proxy";
import { LOCALE_COOKIE } from "./routing";

const request = (path: string, init: { cookie?: string; method?: string } = {}) =>
  new NextRequest(`http://localhost:3000${path}`, {
    method: init.method ?? "GET",
    headers: init.cookie ? { cookie: `${LOCALE_COOKIE}=${init.cookie}` } : {},
  });

describe("isPagePath", () => {
  it.each(["/", "/products", "/en/products/sepeda-x", "/account/orders"])("%s halaman", (p) => {
    expect(isPagePath(p)).toBe(true);
  });

  it.each(["/api/search", "/auth/callback", "/auth/confirm", "/robots.txt", "/sitemap.xml"])(
    "%s bukan halaman",
    (p) => {
      expect(isPagePath(p)).toBe(false);
    },
  );
});

describe("preferredLocaleRedirect", () => {
  it("URL Indonesia → versi Inggris bila pengguna memilih English", () => {
    const res = preferredLocaleRedirect(request("/products?page=2", { cookie: "en" }));
    expect(res?.headers.get("location")).toBe("http://localhost:3000/en/products?page=2");
    expect(preferredLocaleRedirect(request("/", { cookie: "en" }))?.headers.get("location")).toBe(
      "http://localhost:3000/en",
    );
  });

  it("tidak redirect tanpa pilihan, pilihan Indonesia, atau URL yang sudah berbahasa", () => {
    expect(preferredLocaleRedirect(request("/products"))).toBeNull();
    expect(preferredLocaleRedirect(request("/products", { cookie: "id" }))).toBeNull();
    expect(preferredLocaleRedirect(request("/products", { cookie: "fr" }))).toBeNull();
    expect(preferredLocaleRedirect(request("/en/products", { cookie: "en" }))).toBeNull();
  });

  it("tidak mengganggu Server Action (POST)", () => {
    expect(preferredLocaleRedirect(request("/login", { cookie: "en", method: "POST" }))).toBeNull();
  });
});

describe("routeLocale", () => {
  it("URL tanpa prefix dilayani oleh locale id", () => {
    const res = routeLocale(request("/products"));
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/id/products");
  });

  it("prefix /id dibuang (Indonesia tanpa prefix)", () => {
    const res = routeLocale(request("/id/products"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/products");
  });

  it("route handler dan file tidak disentuh", () => {
    for (const path of ["/api/search", "/auth/callback", "/sitemap.xml"]) {
      const res = routeLocale(request(path));
      expect(res.headers.get("x-middleware-rewrite")).toBeNull();
      expect(res.headers.get("location")).toBeNull();
    }
  });
});
