import assert from "node:assert/strict";
import test from "node:test";
import { isProductImageUrl, parseProductInput } from "./product-input";

const valid = { title: "Example", sku: "SKU-001", price: "24.99", stock: "5", categorySlug: "wellness", imageUrl: "https://images.example.com/item.jpg" };

test("manual/CSV prices convert dollars to cents", () => {
  const result = parseProductInput(valid);
  assert.equal(result.data?.price, 2499);
  assert.equal(result.data?.stock, 5);
});
test("API cents are not multiplied again", () => {
  assert.equal(parseProductInput({ ...valid, price: 2499, stock: 0 }, "cents").data?.price, 2499);
});
test("reject invalid prices and stock", () => {
  for (const price of ["-1", "0", "1.001", "1x", "Infinity", "1e2", ""]) assert.ok(parseProductInput({ ...valid, price }).error);
  for (const stock of ["-1", "1.1", "NaN", "Infinity", ""]) assert.ok(parseProductInput({ ...valid, stock }).error);
});
test("reject unsafe or malformed image URLs", () => {
  for (const url of ["http://example.com/a.jpg", "//example.com/a.jpg", "javascript:alert(1)", "https://user:pass@example.com/a.jpg", "/api/private.jpg", "/products/../private.jpg"]) assert.equal(isProductImageUrl(url), false);
  assert.equal(isProductImageUrl("/placeholders/default.svg"), true);
  assert.equal(isProductImageUrl(valid.imageUrl), true);
});
