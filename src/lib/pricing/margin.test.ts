import { describe, expect, it } from "vitest";

import {
  checkPrice,
  floorPrice,
  marginPercent,
  unitCost,
  type Offer,
  formatPercent,
} from "./margin";
import { DEFAULT_VAT_RULES, mergeVatRules, vatOn } from "./vat";

const rules = DEFAULT_VAT_RULES;
const now = new Date("2026-12-29T10:00:00Z");
const vat = vatOn(rules, now);
const noVat = { ...vat, weArePayer: false };
const offer = (o: Partial<Offer> = {}): Offer => ({
  ...{ amountTiyn: 116_000, vatIncluded: true, extraTiyn: 0, validFrom: now },
  supplierVatPayer: true,
  ...o,
});

describe("ставка НДС", () => {
  it("меняется в полночь 1 января 2026 по Казахстану", () => {
    expect(vatOn(rules, new Date("2025-12-31T18:59:59Z")).percent).toBe(12);
    expect(vatOn(rules, new Date("2025-12-31T19:00:00Z")).percent).toBe(16);
  });
  it("сохранённая ставка действует со своей даты и заменяет стандартную на ту же дату", () => {
    const from = (d: string, percent: number) => ({
      effectiveFrom: new Date(d),
      percent,
      weArePayer: true,
    });
    const merged = mergeVatRules([from("2027-02-01", 18), from("2026-01-01", 17)]);
    expect(vatOn(merged, now).percent).toBe(17);
    expect(vatOn(merged, new Date("2027-01-31T10:00:00Z")).percent).toBe(17);
    expect(vatOn(merged, new Date("2027-02-01T10:00:00Z")).percent).toBe(18);
  });
});

describe("себестоимость", () => {
  it("НДС поставщика вычитается один раз, с НДС и без него итог один", () => {
    expect(unitCost(offer(), rules)).toBeCloseTo(100_000);
    expect(unitCost(offer({ amountTiyn: 100_000, vatIncluded: false }), rules)).toBe(100_000);
  });
  it("у поставщика без НДС вычитать нечего", () => {
    expect(unitCost(offer({ supplierVatPayer: false }), rules)).toBe(116_000);
  });
  it("если мы не плательщики, НДС поставщика — наш расход", () => {
    const ours = [noVat];
    expect(unitCost(offer(), ours)).toBe(116_000);
    expect(unitCost(offer({ amountTiyn: 100_000, vatIncluded: false }), ours)).toBeCloseTo(116_000);
  });
  it("доставка прибавляется, а старая закупка считается по старой ставке", () => {
    expect(unitCost(offer({ extraTiyn: 5_000 }), rules)).toBeCloseTo(105_000);
    const old = offer({ amountTiyn: 112_000, validFrom: new Date("2025-06-01") });
    expect(unitCost(old, rules)).toBeCloseTo(100_000);
  });
});

describe("маржа", () => {
  it("считается от цены без НДС", () => {
    expect(marginPercent(145_000, 100_000, vat)).toBeCloseTo(20);
    expect(marginPercent(125_000, 100_000, noVat)).toBeCloseTo(20);
    expect(marginPercent(0, 100, vat)).toBe(-100);
  });
  it("цена ровно на границе разрешена, на тиын ниже — нет", () => {
    expect(floorPrice(100_000, 0, vat)).toBe(116_000);
    expect(floorPrice(100_000, 20, vat)).toBe(145_000);
    expect(checkPrice(145_000, 100_000, 20, vat)).toMatchObject({
      belowCost: false,
      belowMargin: false,
    });
    expect(checkPrice(144_999, 100_000, 20, vat)).toMatchObject({
      belowCost: false,
      belowMargin: true,
    });
    expect(checkPrice(115_999, 100_000, 20, vat)).toMatchObject({
      belowCost: true,
      belowMargin: true,
    });
  });
});

describe("formatPercent", () => {
  it("не прячет маленький убыток за нулём", () => {
    expect(formatPercent(-0.0009)).toBe("меньше 0%");
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(12.46)).toBe("12,5%");
  });
});
