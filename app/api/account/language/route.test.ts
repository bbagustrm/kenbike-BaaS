import { beforeEach, describe, expect, it, vi } from "vitest";

const { getClaims, saveAccountLanguage } = vi.hoisted(() => ({
  getClaims: vi.fn(),
  saveAccountLanguage: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims } }),
}));
vi.mock("@/features/auth/language", () => ({ saveAccountLanguage }));

import { POST } from "./route";

function request(body: unknown, origin: string | null = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/account/language", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      "content-type": "application/json",
      ...(origin && { origin }),
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/account/language", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } } });
  });

  it("menyimpan bahasa akun yang sedang masuk", async () => {
    const res = await POST(request({ locale: "en" }));
    expect(res.status).toBe(204);
    expect(saveAccountLanguage).toHaveBeenCalledWith("user-1", "en");
  });

  it("tamu: tidak ada yang disimpan", async () => {
    getClaims.mockResolvedValue({ data: null });
    const res = await POST(request({ locale: "en" }));
    expect(res.status).toBe(204);
    expect(saveAccountLanguage).not.toHaveBeenCalled();
  });

  it("menolak permintaan dari situs lain atau tanpa Origin", async () => {
    expect((await POST(request({ locale: "en" }, "https://evil.example"))).status).toBe(403);
    expect((await POST(request({ locale: "en" }, null))).status).toBe(403);
    expect(saveAccountLanguage).not.toHaveBeenCalled();
  });

  it("menolak bahasa yang tidak dikenal", async () => {
    expect((await POST(request({ locale: "fr" }))).status).toBe(400);
    expect((await POST(request("en"))).status).toBe(400);
    expect(saveAccountLanguage).not.toHaveBeenCalled();
  });
});
