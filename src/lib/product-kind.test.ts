import { describe, expect, it } from "vitest";

import { titleWithKind } from "./product-kind";

describe("titleWithKind", () => {
  it.each([
    ["AM 75-A 20/5", "kip", "Амперметр AM 75-A 20/5"],
    ["ВА 98 340010 400Н 315А", "avtomaty", "Автоматический выключатель ВА 98 340010 400Н 315А"],
    ["CJX2-1210 12А", "kommutatsiya", "Контактор CJX2-1210 12А"],
    ["HD11-400/38", "kommutatsiya", "Рубильник HD11-400/38"],
    ["BP32И-37В 71250 400A", "kommutatsiya", "Рубильник BP32И-37В 71250 400A"],
    ["PB3-10/630-II", "kommutatsiya", "Разъединитель PB3-10/630-II"],
    ["РВЗ-20/630-III", "kommutatsiya", "Разъединитель РВЗ-20/630-III"],
    ["ПТ-1,1-10-10А (55*410)", "zashchita", "Предохранитель ПТ-1,1-10-10А (55*410)"],
    ["ВНА-10/630 ПI с ПКТ", "vysokovoltnoe", "Выключатель нагрузки ВНА-10/630 ПI с ПКТ"],
    ["ТОЛ-10-600/5", "transformatory", "Трансформатор тока ТОЛ-10-600/5"],
    [
      "UTP Cat 5e PE 4x2xAWG 24/1 8*0.48",
      "kabel-provod",
      "Кабель витая пара UTP Cat 5e PE 4x2xAWG 24/1 8*0.48",
    ],
  ])("says what %s is", (title, category, expected) => {
    expect(titleWithKind(title, category)).toBe(expected);
  });

  it.each([
    ["Амперметр ЭП-75 300/5А", "kip"],
    ["Контактор CJX2-1210", "kommutatsiya"],
    ["Предохранитель ПТ-1,1-10-10А", "zashchita"],
    ["MD5 100x10", "kommutatsiya"],
    ["MS828 BLACK", "kommutatsiya"],
    ["AM 75-A 20/5", "prochee"],
  ])("leaves %s alone", (title, category) => {
    expect(titleWithKind(title, category)).toBe(title);
  });
});
