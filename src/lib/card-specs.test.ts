import { describe, expect, it } from "vitest";

import { cardSpecs } from "./card-specs";

describe("cardSpecs", () => {
  it("shows a breaker's current, poles and curve", () => {
    expect(
      cardSpecs({
        categorySlug: "avtomaty",
        attrs: { ratedCurrent: 16, poles: 3, curve: "C", breakingCapacity: 6 },
      })
    ).toEqual(["16 А", "3P", "хар-ка C"]);
  });

  it("joins cable cores and cross-section", () => {
    expect(
      cardSpecs({
        categorySlug: "kabel-provod",
        material: "Медь",
        cores: 3,
        crossSection: 2.5,
        voltage: 0.66,
        attrs: {},
      })
    ).toEqual(["Медь", "3×2,5 мм²", "0,66 кВ"]);
  });

  it("skips empty values and unknown categories fall back to cable fields", () => {
    expect(cardSpecs({ categorySlug: "krepezh", attrs: { thread: "M8" } })).toEqual(["M8"]);
    expect(cardSpecs({ categorySlug: "unknown", voltage: 10 })).toEqual(["10 кВ"]);
  });
});
