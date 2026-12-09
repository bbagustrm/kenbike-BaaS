import { describe, expect, it } from "vitest";

import { formatDate, formatDateTime, formatNumber, formatRupiah } from "./format";

// Intl puts a non-breaking space (U+00A0) between "Rp" and the number.
const normalize = (s: string) => s.replace(/ /g, " ");

describe("formatRupiah", () => {
  it("memformat tanpa desimal dengan pemisah ribuan titik", () => {
    expect(normalize(formatRupiah(1250000))).toBe("Rp 1.250.000");
  });

  it("memformat nol", () => {
    expect(normalize(formatRupiah(0))).toBe("Rp 0");
  });
});

describe("formatDate", () => {
  it("memakai zona waktu Asia/Jakarta", () => {
    // 2026-10-10T20:00Z = 11 Okt 2026 03:00 WIB
    expect(formatDate("2026-10-10T20:00:00Z")).toBe("11 Okt 2026");
    expect(formatDateTime("2026-10-10T20:00:00Z")).toContain("03.00");
  });
});

describe("format per bahasa", () => {
  it("tanggal bahasa Inggris memakai urutan hari-bulan dan jam 24", () => {
    expect(formatDate("2026-10-10T20:00:00Z", "en")).toBe("11 Oct 2026");
    expect(formatDateTime("2026-10-10T20:00:00Z", "en")).toBe("11 Oct 2026, 03:00");
  });

  it("angka desimal mengikuti bahasa", () => {
    expect(formatNumber(1.5)).toBe("1,5");
    expect(formatNumber(1.5, "en")).toBe("1.5");
    expect(formatNumber(4, "en", { minimumFractionDigits: 1 })).toBe("4.0");
  });

  it("harga tetap notasi Rupiah Indonesia", () => {
    expect(normalize(formatRupiah(450000))).toBe("Rp 450.000");
  });
});
