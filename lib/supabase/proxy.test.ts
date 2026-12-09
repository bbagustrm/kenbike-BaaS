import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { authRedirect } from "./proxy";

const request = (path: string) => new NextRequest(`http://localhost:3000${path}`);
const location = (path: string, isSignedIn: boolean) =>
  authRedirect(request(path), isSignedIn)?.headers.get("location") ?? null;

describe("authRedirect", () => {
  it("tamu ke halaman akun → login dengan next tanpa prefix bahasa", () => {
    expect(location("/account/orders?page=2", false)).toBe(
      "http://localhost:3000/login?next=%2Faccount%2Forders%3Fpage%3D2",
    );
    expect(location("/en/checkout", false)).toBe("http://localhost:3000/en/login?next=%2Fcheckout");
  });

  it("pengguna login di halaman login → beranda dalam bahasanya", () => {
    expect(location("/login", true)).toBe("http://localhost:3000/");
    expect(location("/en/register", true)).toBe("http://localhost:3000/en");
  });

  it("halaman publik tidak di-redirect", () => {
    expect(location("/products", false)).toBeNull();
    expect(location("/en/products", true)).toBeNull();
    expect(location("/en", false)).toBeNull();
    // Prefix lookalikes are not protected pages.
    expect(location("/accounting", false)).toBeNull();
  });
});
