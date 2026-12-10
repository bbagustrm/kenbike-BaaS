import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import en from "@/messages/en.json";
import id from "@/messages/id.json";

import {
  canDownloadInvoice,
  canDownloadLabel,
  documentFileName,
  type PaymentType,
  paymentMethodLabel,
} from "./data";

const typeNames = (messages: typeof id) => {
  const t = createTranslator({ locale: "id", messages, namespace: "Invoice.paymentTypes" });
  return (type: PaymentType) => t(type);
};

describe("akses dokumen", () => {
  it("invoice hanya setelah dibayar", () => {
    expect(canDownloadInvoice("paid")).toBe(true);
    expect(canDownloadInvoice("refunded")).toBe(true);
    expect(canDownloadInvoice("refund_pending")).toBe(true);
    expect(canDownloadInvoice("pending_payment")).toBe(false);
    expect(canDownloadInvoice("expired")).toBe(false);
  });

  it("resi hanya untuk pesanan dibayar yang masih dikirim", () => {
    expect(canDownloadLabel("paid", "processing")).toBe(true);
    expect(canDownloadLabel("paid", null)).toBe(true);
    expect(canDownloadLabel("paid", "cancelled")).toBe(false);
    expect(canDownloadLabel("refunded", "delivered")).toBe(false);
  });
});

describe("paymentMethodLabel", () => {
  it("menggabungkan tipe & kanal", () => {
    const names = typeNames(id);
    expect(paymentMethodLabel("bank_transfer", "bca", names)).toBe("Transfer bank (VA) · BCA");
    expect(paymentMethodLabel("qris", "qris", names)).toBe("QRIS");
    expect(paymentMethodLabel(null, "bni", names)).toBe("BNI");
    expect(paymentMethodLabel(null, null, names)).toBeNull();
  });

  it("nama tipe mengikuti bahasa; tipe baru dari Midtrans tetap terbaca", () => {
    expect(paymentMethodLabel("credit_card", null, typeNames(en))).toBe("Credit/debit card");
    expect(paymentMethodLabel("direct_debit", "bri", typeNames(en))).toBe("direct debit · BRI");
  });
});

describe("documentFileName", () => {
  it("hanya karakter aman", () => {
    expect(documentFileName("Invoice", "KB-20261014-0001")).toBe("Invoice-KB-20261014-0001.pdf");
    expect(documentFileName("Resi", 'KB-1"\r\n')).toBe("Resi-KB-1.pdf");
  });
});
