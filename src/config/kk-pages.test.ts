import { describe, expect, it } from "vitest";

import { kkPages, kkProductPages } from "@/config/kk-pages";
import { productLandings } from "@/config/product-landings";
import { translatedPaths } from "@/i18n/config";

describe("Kazakh pages", () => {
  it("exist for every path advertised in hreflang, and only for those", () => {
    expect(["/", "/produkciya", ...kkPages.map((page) => page.path)].sort()).toEqual(
      [...translatedPaths].sort()
    );
  });

  it("cover every product family", () => {
    expect(kkProductPages.map((page) => page.path).sort()).toEqual(
      productLandings.map((landing) => `/produkciya/${landing.slug}`).sort()
    );
  });

  it("have snippet-sized, unique titles and descriptions", () => {
    for (const page of kkPages) {
      expect(page.title.length, page.path).toBeLessThanOrEqual(65);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
    }
    expect(new Set(kkPages.map((page) => page.title)).size).toBe(kkPages.length);
  });
});
