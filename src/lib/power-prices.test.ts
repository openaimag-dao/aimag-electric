import { describe, expect, it } from "vitest";

import { pricesByPower } from "./power-prices";

const item = (title: string, price: number | null) => ({ title, slug: `${title}-${price}`, price });

describe("pricesByPower", () => {
  it("puts oil and dry transformers of one power in a row, cheapest price first", () => {
    const rows = pricesByPower([
      item("Трансформатор сухой ТСЛ-1000/6(10)-0,4 У3, Д/Ун-11", 7_628_940),
      item("Трансформатор ТМГ 1000/6(10)-0,4 У1", 5_364_000),
      item("Трансформатор ТМГ 100/10/0,4кВ-У1, У/Ун-0", null),
      item("Трансформатор сухой ТСЛ-100/6(10)-0,4 У3, У/Zн-11", 2_992_330),
      item("Трансформатор сухой ТСЛ-100/6(10)-0,4 У3, Д/Ун-11", 2_849_770),
      item("Трансформатор ТМГ-100/6(10)-0,4 У1", 1_104_000),
    ]);
    expect(rows.map((row) => [row.power, row.tmg?.price, row.tsl?.price])).toEqual([
      [100, 1_104_000, 2_849_770],
      [1000, 5_364_000, 7_628_940],
    ]);
  });

  it("keeps a power without a price and skips other products", () => {
    expect(
      pricesByPower([
        item("Трансформатор ТМГ 40/6-0,4кВ", null),
        item("Трансформатор силовой масляный ТМ 25–2500 кВА", null),
        item("Трансформатор тока ТОЛ-10-100/5", 1),
      ])
    ).toEqual([{ power: 40, tmg: { slug: "Трансформатор ТМГ 40/6-0,4кВ-null", price: null } }]);
  });
});
