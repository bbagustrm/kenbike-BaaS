import { describe, expect, it } from "vitest";

import { isProductImagePath, productImagePath } from "./images";

const productId = "11111111-2222-4333-8444-555555555555";
const fileId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

describe("isProductImagePath", () => {
  it("menerima path yang dibuat productImagePath", () => {
    expect(isProductImagePath(productImagePath(productId, fileId, "webp"), productId)).toBe(true);
  });

  it.each([
    `products/${productId}/../../etc/passwd.jpg`,
    `products/other-product/${fileId}.jpg`,
    `products/${productId}/${fileId}.gif`,
    `${productId}/${fileId}.jpg`,
  ])("menolak %s", (path) => {
    expect(isProductImagePath(path, productId)).toBe(false);
  });
});
