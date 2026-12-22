import { describe, expect, it } from "vitest";
import { MAX_SEO_TITLE, productSeoTitle } from "./product-seo-title";

describe("productSeoTitle", () => {
  it("keeps city, price intent and shop name for short names", () => {
    expect(productSeoTitle("ВВГнг 3×2,5")).toBe(
      "ВВГнг 3×2,5 — купить в Шымкенте, цена · AIMAG ELECTRIC"
    );
  });
  it("drops the suffix step by step as the name grows, never exceeding the limit", () => {
    for (let n = 1; n <= MAX_SEO_TITLE; n++) {
      const title = productSeoTitle("т".repeat(n));
      expect(title.length).toBeLessThanOrEqual(MAX_SEO_TITLE);
    }
    expect(productSeoTitle("т".repeat(45))).toBe(`${"т".repeat(45)} — цена в Шымкенте`);
  });
  it("leaves an already long name whole", () => {
    const name = "т".repeat(90);
    expect(productSeoTitle(name)).toBe(name);
  });
});
