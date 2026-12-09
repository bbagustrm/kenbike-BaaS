import { describe, expect, it } from "vitest";

import { validationT } from "@/i18n/testing";

import { commentSchema, parseReplies } from "./types";

describe("parseReplies", () => {
  it("memetakan balasan & membuang item rusak", () => {
    expect(
      parseReplies([
        { id: "a", author_name: "Admin", author_is_admin: true, body: "Ready", created_at: "t" },
        { id: "b" },
        null,
        { id: "c", body: "Spam", is_hidden: true, created_at: "u" },
      ]),
    ).toEqual([
      {
        id: "a",
        authorName: "Admin",
        authorIsAdmin: true,
        body: "Ready",
        isHidden: false,
        createdAt: "t",
      },
      {
        id: "c",
        authorName: "Pengguna KenBike",
        authorIsAdmin: false,
        body: "Spam",
        isHidden: true,
        createdAt: "u",
      },
    ]);
    expect(parseReplies("x")).toEqual([]);
  });
});

describe("commentSchema", () => {
  it("wajib diisi & dipangkas", () => {
    expect(commentSchema(validationT).safeParse("   ").success).toBe(false);
    expect(commentSchema(validationT).parse("  Ready? ")).toBe("Ready?");
  });
});
