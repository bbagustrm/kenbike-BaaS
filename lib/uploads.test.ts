import { describe, expect, it } from "vitest";

import { validationT } from "@/i18n/testing";

import { validateImageFile } from "./uploads";

describe("validateImageFile", () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], "foto", { type });

  const check = (type: string, size: number) => validateImageFile(file(type, size), validationT);

  it("menerima JPG kecil", () => expect(check("image/jpeg", 1000)).toBeNull());
  it("menolak GIF", () => expect(check("image/gif", 1000)).toMatch(/format/));
  it("menolak file > 5 MB", () => expect(check("image/png", 5 * 1024 * 1024 + 1)).toMatch(/5 MB/));
});
