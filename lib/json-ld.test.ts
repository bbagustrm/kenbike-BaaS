import { describe, expect, it } from "vitest";

import { serializeJsonLd } from "./json-ld";

describe("serializeJsonLd", () => {
  it("tidak menyisakan karakter < sehingga teks tidak bisa menutup tag <script>", () => {
    const output = serializeJsonLd({
      description: '</script><script>alert("xss")</script>',
    });

    expect(output).not.toContain("<");
    expect(output).toContain("\\u003c/script>");
  });

  it("hasilnya terbaca kembali sebagai data yang sama", () => {
    const data = {
      "@type": "Product",
      name: "Commuter Bar <OS> 31.8",
      offers: { lowPrice: 150000, highPrice: 175000 },
      image: ["https://example.com/a.jpg"],
    };

    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });

  it("tidak mengubah JSON yang tidak berisi <", () => {
    const data = { name: "Stem Yor 90 mm", rating: 4.8 };

    expect(serializeJsonLd(data)).toBe(JSON.stringify(data));
  });
});
