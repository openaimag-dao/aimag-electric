import { describe, expect, it } from "vitest";
import { categorySeo } from "@/config/category-seo";
import { industrialCablePages } from "@/config/industrial-cable-pages";
import { MAX_SEO_TITLE, pageTitle, productSeoTitle, brandSuffix } from "./product-seo-title";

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

describe("brandSuffix", () => {
  it("adds the brand only when the name does not already say it", () => {
    expect(brandSuffix("Автомат защ.двигат. 3P 10-16А Z-MS-16/3 Moeller", "Moeller")).toBe("");
    expect(brandSuffix("Кабель ВВГнг 3×2,5", "Кольчугино")).toBe(", Кольчугино");
    expect(brandSuffix("Изолятор ИПУ-10", "Без бренда")).toBe("");
    expect(brandSuffix("Изолятор ИПУ-10", null)).toBe("");
    expect(brandSuffix("автомат iek ва47-29", "IEK")).toBe("");
  });
});

describe("pageTitle", () => {
  it("leaves the shop name to the layout only when the whole title fits", () => {
    const fits = "т".repeat(MAX_SEO_TITLE - " · AIMAG ELECTRIC".length);
    expect(pageTitle(fits)).toBe(fits);
    expect(pageTitle(`${fits}т`)).toEqual({ absolute: `${fits}т` });
  });
});

describe("titles of sections and cable pages", () => {
  it("fit into a search result", () => {
    const titles = [
      ...Object.values(categorySeo).map((section) => section.metaTitle),
      ...industrialCablePages.map((page) => page.title),
    ];
    expect(titles.filter((title) => title.length > MAX_SEO_TITLE)).toEqual([]);
  });
});
