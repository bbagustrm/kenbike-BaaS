import { describe, expect, it } from "vitest";

import { validateImageFile } from "./uploads";

describe("validateImageFile", () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], "foto", { type });

  it("menerima JPG kecil", () => expect(validateImageFile(file("image/jpeg", 1000))).toBeNull());
  it("menolak GIF", () => expect(validateImageFile(file("image/gif", 1000))).toMatch(/format/));
  it("menolak file > 5 MB", () =>
    expect(validateImageFile(file("image/png", 5 * 1024 * 1024 + 1))).toMatch(/5 MB/));
});
