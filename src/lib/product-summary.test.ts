import { describe, expect, it } from "vitest";

import { productSummary } from "@/lib/product-summary";

describe("productSummary", () => {
  it("uses the family note and the filled parameters only", () => {
    expect(
      productSummary({
        title: "РВЗ-10/630",
        note: "Разъединитель.",
        specs: [
          { label: "Тип", value: "Разъединитель" },
          { label: "Номинальный ток", value: "630 А" },
          { label: "Сечение", value: "2.5 мм²" },
          { label: "Жил", value: "0" },
        ],
      })
    ).toEqual(["Разъединитель.", "РВЗ-10/630: номинальный ток — 630 А; сечение — 2,5 мм²."]);
  });

  it("stays empty when the product family is unknown", () => {
    expect(productSummary({ title: "Товар", specs: [{ label: "Масса", value: "2 кг" }] })).toEqual(
      []
    );
  });
});
