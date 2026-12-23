import { describe, expect, it } from "vitest";

import { catalogSearchHref, slugSearchQuery } from "@/lib/slug-fallback";

describe("slugSearchQuery", () => {
  it("keeps the words of a product slug and drops the size digits", () => {
    expect(slugSearchQuery("kabel-avvg-2-2-5")).toBe("kabel avvg");
    expect(slugSearchQuery("avtomat-va47-29-3p-16a")).toBe("avtomat");
  });

  it("gives up on slugs without words", () => {
    expect(slugSearchQuery("12345")).toBeNull();
    expect(slugSearchQuery("x-1")).toBeNull();
  });

  it("builds a catalog search link", () => {
    expect(catalogSearchHref("кабель аввг")).toBe(
      "/catalog?q=%D0%BA%D0%B0%D0%B1%D0%B5%D0%BB%D1%8C+%D0%B0%D0%B2%D0%B2%D0%B3"
    );
  });
});
