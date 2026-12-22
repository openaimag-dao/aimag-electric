import { describe, expect, it } from "vitest";

import { fitsProduct, pickFitting, voltageOf } from "./cross-sell-fit";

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

  it("reads voltage from the name when the attribute is empty", () => {
    expect(voltageOf({ ...base, slug: "a", title: "Разрядник ОПН напр. 10000В HY5WS-17/50" })).toBe(
      10
    );
    expect(voltageOf({ ...base, slug: "b", title: "Выключатель ВНР-10 кВ" })).toBe(10);
    expect(voltageOf({ ...base, slug: "c", title: "Трансформатор Т-0,66 кВ" })).toBe(0.66);
    expect(voltageOf({ ...base, slug: "d", title: "Наконечник ТА 16-8" })).toBeNull();
    expect(
      fitsProduct(cable, { ...base, slug: "opn", title: "Разрядник ОПН напр. 10000В HY5WS-17/50" })
    ).toBe(false);
  });

  it("drops lugs of unknown size and zero-priced items", () => {
    const sleeve = {
      ...base,
      slug: "ga",
      title: "Гильза ГА 11(70-11)",
      categorySlug: "kabelnaya-armatura",
    };
    expect(fitsProduct(cable, sleeve)).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "free", price: 0 })).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "clip", categorySlug: "krepezh" })).toBe(true);
  });
});
