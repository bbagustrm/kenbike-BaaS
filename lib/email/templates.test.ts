import { describe, expect, it } from "vitest";

import {
  adminNewMessageEmail,
  chatReplyEmail,
  escapeHtml,
  orderCancelledEmail,
  refundCompletedEmail,
  renderEmail,
} from "./templates";

describe("escapeHtml", () => {
  it("menetralkan tag & atribut", () => {
    expect(escapeHtml(`<script>alert("x")</script>&'`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;",
    );
  });
});

describe("renderEmail", () => {
  it("isi dari pengguna di-escape di HTML, teks polos tetap utuh", () => {
    const { html, text } = renderEmail({
      locale: "id",
      title: "Judul",
      paragraphs: ["Halo <b>kamu</b>"],
      quote: "<img src=x onerror=alert(1)>",
      cta: { label: "Buka", url: "http://localhost:3000/a?b=1&c=2" },
      footer: "Kaki",
    });
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;b&gt;kamu&lt;/b&gt;");
    expect(html).toContain('href="http://localhost:3000/a?b=1&amp;c=2"');
    expect(text).toContain("Buka: http://localhost:3000/a?b=1&c=2");
  });

  it("menandai bahasa dokumen", () => {
    const layout = { title: "T", paragraphs: [], cta: { label: "L", url: "u" }, footer: "F" };
    expect(renderEmail({ ...layout, locale: "en" }).html).toContain('<html lang="en">');
    expect(renderEmail({ ...layout, locale: "id" }).html).toContain('<html lang="id">');
  });
});

describe("template", () => {
  it("balasan chat memotong pratinjau panjang", () => {
    const email = chatReplyEmail("id", {
      subject: "Tanya ukuran",
      preview: "x".repeat(500),
      url: "u",
    });
    expect(email.subject).toBe("Balasan baru dari KenBike: Tanya ukuran");
    expect(email.text).toContain("…");
  });

  it("pembatalan meminta rekening bila belum diisi", () => {
    const email = orderCancelledEmail("id", {
      orderNumber: "KB-1",
      amount: 125000,
      byAdmin: true,
      needsAccount: true,
      url: "u",
    });
    expect(email.subject).toBe("Pesanan KB-1 dibatalkan");
    expect(email.text).toContain("Isi data rekening: u");
    expect(email.text).toMatch(/Rp\s?125\.000/);
  });

  it("memakai bahasa Inggris untuk akun berbahasa Inggris", () => {
    const email = refundCompletedEmail("en", { orderNumber: "KB-1", amount: 125000, url: "u" });
    expect(email.subject).toBe("Refund for order KB-1 transferred");
    expect(email.text).toContain("View transfer receipt: u");
    expect(email.html).toContain("Please don’t reply");
    // Amounts stay in Rupiah format whatever the language.
    expect(email.text).toMatch(/Rp\s?125\.000/);
  });

  it("isi pengguna tidak dibaca sebagai sintaks pesan", () => {
    const email = chatReplyEmail("en", { subject: "Size {x} 'L'", preview: "p", url: "u" });
    expect(email.subject).toBe("New reply from KenBike: Size {x} 'L'");
  });

  it("notifikasi admin punya kaki email sendiri", () => {
    const email = adminNewMessageEmail("id", {
      customerName: "Budi",
      subject: "Stok",
      preview: "Ada?",
      url: "u",
    });
    expect(email.subject).toBe("Pesan baru dari Budi: Stok");
    expect(email.html).toContain("Notifikasi admin KenBike.");
  });
});
