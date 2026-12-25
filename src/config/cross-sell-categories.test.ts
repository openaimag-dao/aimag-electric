import { describe, expect, it } from "vitest";

import { CROSS_SELL_CATEGORIES, crossSellPairsFor } from "./cross-sell-categories";

/** Titles a pair lets through, for the categories that carry a title filter. */
function allowed(source: string, target: string, titles: string[]): string[] {
  const pair = CROSS_SELL_CATEGORIES[source]?.find(
    (p) => (typeof p === "string" ? p : p.slug) === target
  );
  if (!pair) return [];
  return typeof pair === "string" ? titles : titles.filter((t) => pair.match?.test(t) ?? true);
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

  it("SIP wire gets SIP clamps; a house cable does not", () => {
    const slugs = (title: string) => crossSellPairsFor("kabel-provod", title).map((p) => p.slug);
    expect(slugs("Провод СИП-4 4×50-0,6/1")).toEqual(["armatura-sip", "kabelnaya-armatura"]);
    expect(slugs("Провод СИП-2 3х35+1х54,6")).toContain("armatura-sip");
    expect(slugs("Провод СИП-3 1×70-20")).toEqual(["kabelnaya-armatura"]);
    expect(slugs("Кабель ВВГ нг 3×2,5")).toEqual(["kabelnaya-armatura"]);
  });

  it("next to a SIP clamp: SIP wire only, not house cable", () => {
    expect(
      allowed("armatura-sip", "kabel-provod", [
        "Провод СИП-4 4×50-0,6/1",
        "Кабель ВВГ нг 3×2,5",
        "Провод АС-95/16",
      ])
    ).toEqual(["Провод СИП-4 4×50-0,6/1"]);
  });
});
