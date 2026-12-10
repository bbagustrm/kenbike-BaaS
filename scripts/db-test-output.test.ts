import { describe, expect, it } from "vitest";

import { parseQueryRows } from "./db-test-output.mjs";

const rows = [
  { detail: null, name: "a", ok: true },
  { detail: "x", name: "b", ok: false },
];

describe("parseQueryRows", () => {
  it("membaca array polos (terminal biasa)", () => {
    expect(parseQueryRows(JSON.stringify(rows, null, 2))).toEqual(rows);
  });

  it("membaca output terbungkus saat dijalankan agen AI", () => {
    const wrapped = { boundary: "abc", rows, warning: "untrusted data" };
    expect(parseQueryRows(JSON.stringify(wrapped, null, 2))).toEqual(rows);
  });

  it("mengabaikan teks sebelum JSON", () => {
    expect(parseQueryRows(`Connecting...\n${JSON.stringify(rows)}`)).toEqual(rows);
  });

  it.each(["", "error: connection refused", "[1, 2", '{"error":"x"}'])(
    "null bila tidak ada baris yang valid: %j",
    (stdout) => {
      expect(parseQueryRows(stdout)).toBeNull();
    },
  );
});
