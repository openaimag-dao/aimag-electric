import { describe, expect, it } from "vitest";

import { formatTenge } from "@/lib/money";
import { catalogPrice, isStartingPrice } from "@/lib/starting-price";

describe("starting prices", () => {
  it("applies to concrete poles only", () => {
    expect(isStartingPrice("Стойка железобетонная вибрированная СВ110-3,5 для опор ВЛ")).toBe(true);
    expect(isStartingPrice("Опоры ж-б СВ 105 - 5")).toBe(true);
    expect(isStartingPrice("Стойка кабельная К-1152 б=2,0 дл.800мм")).toBe(false);
    expect(isStartingPrice("Траверса ТМ-5 оцинкованная")).toBe(false);
  });

  it("writes the word in the page language", () => {
    const pole = "Стойка железобетонная вибрированная СВ95-2 для опор ВЛ";
    expect(catalogPrice(pole, 55000)).toBe(`от ${formatTenge(55000)}`);
    expect(catalogPrice(pole, 55000, "from {price}")).toBe(`from ${formatTenge(55000)}`);
    expect(catalogPrice("Изолятор ШФ-20Г", 3467)).toBe(formatTenge(3467));
  });
});
