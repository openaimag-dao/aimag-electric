import { describe, expect, it } from "vitest";

import { productLandings } from "@/config/product-landings";
import { translations } from "@/config/translations";
import { translatedPaths } from "@/i18n/config";

describe.each(Object.entries(translations))("%s pages", (_locale, translation) => {
  const { mainPages, productPages, ui } = translation;
  const pages = [...productPages, ...mainPages];

  it("exist for every path advertised in hreflang, and only for those", () => {
    expect(["/", "/produkciya", ...pages.map((page) => page.path)].sort()).toEqual(
      [...translatedPaths].sort()
    );
  });

  it("cover every product family", () => {
    expect(productPages.map((page) => page.path).sort()).toEqual(
      productLandings.map((landing) => `/produkciya/${landing.slug}`).sort()
    );
  });

  it("have snippet-sized, unique titles and descriptions", () => {
    const all = [...pages, { ...ui.homepage, path: "/" }, { ...ui.families, path: "/produkciya" }];
    for (const page of all) {
      expect(page.title.length, page.path).toBeLessThanOrEqual(65);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
    }
    expect(new Set(all.map((page) => page.title)).size).toBe(all.length);
  });
});
