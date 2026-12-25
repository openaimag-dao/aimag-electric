import { describe, expect, it } from "vitest";

import { filterProductOptions } from "./product-options";

const products = [
  { id: "a", label: "Кабель ВВГнг 3×2,5 (ALG-1)" },
  { id: "b", label: "Кабель АВВГ 3×2,5 (ALG-2)" },
  { id: "c", label: "Автомат ВА47-29 C16 (1299)" },
  { id: "d", label: "Кабель ВВГнг 5×4 (ALG-3)" },
];

describe("filterProductOptions", () => {
  it("keeps products holding every typed word, by title or SKU", () => {
    expect(filterProductOptions(products, "ввгнг 3×2", "").options.map((p) => p.id)).toEqual(["a"]);
    expect(filterProductOptions(products, "1299", "").options.map((p) => p.id)).toEqual(["c"]);
    // "х" typed in Cyrillic or Latin, or "*", finds "3×2,5"
    expect(filterProductOptions(products, "ввгнг 3х2,5", "").options.map((p) => p.id)).toEqual([
      "a",
    ]);
    expect(filterProductOptions(products, "ввгнг 3 x 2,5", "").options.map((p) => p.id)).toEqual([
      "a",
    ]);
    expect(filterProductOptions(products, "КАБЕЛЬ", "").matched).toBe(3);
  });

  it("always keeps the selected product, first", () => {
    const r = filterProductOptions(products, "автомат", "d");
    expect(r.options.map((p) => p.id)).toEqual(["d", "c"]);
    expect(r.matched).toBe(1);
  });

  it("caps the list", () => {
    expect(filterProductOptions(products, "", "", 2).options).toHaveLength(2);
    expect(filterProductOptions(products, "", "c", 2).options.map((p) => p.id)).toEqual(["c", "a"]);
  });
});
