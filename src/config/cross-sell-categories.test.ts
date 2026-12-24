import { describe, expect, it } from "vitest";

import { CROSS_SELL_CATEGORIES } from "./cross-sell-categories";

/** Titles a pair lets through, for the categories that carry a title filter. */
function allowed(source: string, target: string, titles: string[]): string[] {
  const pair = CROSS_SELL_CATEGORIES[source]?.find(
    (p) => (typeof p === "string" ? p : p.slug) === target
  );
  if (!pair) return [];
  return typeof pair === "string" ? titles : titles.filter((t) => pair.match.test(t));
}

describe("cross-sell pairs", () => {
  it("next to a breaker: enclosures, DIN terminals, ferrules — not trays, locks or bolts", () => {
    expect(
      allowed("avtomaty", "shchity-korpusa", [
        "Бокс ЩРВ-П-36 модулей встр. платик IP41",
        "Щиток ЩУРв-1-12",
        "Корпус ЩРн-48 (670х330х120) IP54",
        "Лоток лестничный 300х150х3000мм",
        "Замок MS828",
        "Коробка ЭЛФО 040-038 (расп. о/п) 65х40 IP54",
        "Коробка распаянная пылевлагозащитная с эл. мембранным вводом УПр65/40.1.3.",
      ])
    ).toEqual([
      "Бокс ЩРВ-П-36 модулей встр. платик IP41",
      "Щиток ЩУРв-1-12",
      "Корпус ЩРн-48 (670х330х120) IP54",
    ]);
    expect(
      allowed("avtomaty", "elektroustanovochnye", [
        "Клемма на дин/рейку-150 мм",
        "Стопор на DIN-рейку EW-35",
        "Розетка накладная 2-местная",
      ])
    ).toEqual(["Клемма на дин/рейку-150 мм", "Стопор на DIN-рейку EW-35"]);
    expect(
      allowed("avtomaty", "kabelnaya-armatura", [
        "Наконечник штыревой НШВИ 2,5-12",
        "Маркировка для клемм WDIR ZB5, от 1 до 100",
        "Наконечник медный ТМЛ 95-12-15",
      ])
    ).toEqual(["Наконечник штыревой НШВИ 2,5-12", "Маркировка для клемм WDIR ZB5, от 1 до 100"]);
    const targets = CROSS_SELL_CATEGORIES.avtomaty.map((p) => (typeof p === "string" ? p : p.slug));
    expect(targets).not.toContain("krepezh");
    expect(targets).not.toContain("shiny-metall");
  });
});
