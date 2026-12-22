import { describe, expect, it } from "vitest";

import { fitsProduct, pickFitting } from "./cross-sell-fit";

const base = {
  availability: "in_stock",
  price: 100,
  popularity: 0,
  voltage: null,
  crossSection: null,
};
const cable = { ...base, slug: "vvg-3x2-5", crossSection: 2.5 };

describe("cross-sell fit", () => {
  it("drops high-voltage items for a low-voltage cable", () => {
    expect(fitsProduct(cable, { ...base, slug: "opn-10", voltage: 10 })).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "t-066", voltage: 0.66 })).toBe(true);
  });

  it("drops lugs of a far-off section and keeps unknown ones", () => {
    expect(fitsProduct(cable, { ...base, slug: "ta-16", crossSection: 16 })).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "ta-2-5", crossSection: 2.5 })).toBe(true);
    expect(fitsProduct(cable, { ...base, slug: "clip" })).toBe(true);
  });

  it("keeps high-voltage pairs for a high-voltage product", () => {
    const insulator = { ...base, slug: "ios-10", voltage: 10 };
    expect(fitsProduct(insulator, { ...base, slug: "opn-10", voltage: 10 })).toBe(true);
    expect(fitsProduct(insulator, { ...base, slug: "va-04", voltage: 0.4 })).toBe(false);
  });

  it("puts in-stock, priced, nearest-section items first", () => {
    const picked = pickFitting(
      cable,
      [
        { ...base, slug: "far", crossSection: 4, popularity: 9 },
        { ...base, slug: "near", crossSection: 2.5 },
        { ...base, slug: "out", crossSection: 2.5, availability: "out_of_stock", popularity: 99 },
      ],
      2
    );
    expect(picked.map((p) => p.slug)).toEqual(["near", "far"]);
  });
});
