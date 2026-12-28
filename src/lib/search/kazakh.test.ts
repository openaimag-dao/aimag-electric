import { describe, expect, it } from "vitest";

import { DEFAULT_SYNONYM_GROUPS } from "@/config/search-synonyms";
import {
  buildSearchIndex,
  search,
  similarProducts,
  type SearchDocInput,
} from "@/lib/search/engine";
import { foldKazakh, translateKazakh } from "@/lib/search/kazakh";

const doc = (id: string, title: string): SearchDocInput => ({
  id,
  sku: `ART-${id}`,
  title,
  extra: [],
  inStock: true,
  popularity: 0,
});

const index = buildSearchIndex(
  [
    doc("a16", "Автоматический выключатель ВА47-63 3Р 16А"),
    doc("a25", "Автоматический выключатель ВА47-63 3Р 25А"),
    doc("vvg", "Кабель ВВГнг 3×2,5"),
    doc("sip", "Провод СИП-3 1×50"),
    doc("tt", "Трансформатор тока Т-0,66 200/5"),
    doc("tmg", "Трансформатор масляный ТМГ-160"),
    doc("shs", "Изолятор ШС-10"),
    doc("sham", "Шайба ШАМ 30/17 (КВТ)"),
    doc("lamp", "Лампа светодиодная 11W"),
  ],
  DEFAULT_SYNONYM_GROUPS
);

describe("translateKazakh", () => {
  it.each([
    ["кәбіл", "кабель"],
    ["сым", "провод"],
    ["автоматты ажыратқыш 3Р 16А", "автоматический выключатель 3Р 16А"],
    ["ток трансформаторы", "трансформатор тока"],
    ["жылу шөгетін түтік", "термоусадочная трубка"],
  ])("rewords %s", (kk, ru) => expect(translateKazakh(kk)).toBe(ru));

  it("strips plural, possessive and case endings", () => {
    expect(translateKazakh("ажыратқыштар")).toBe("выключатель");
    expect(translateKazakh("кабель ұштықтары")).toBe("кабельный наконечник");
    expect(translateKazakh("кабель ұштығы")).toBe("кабельный наконечник");
    expect(translateKazakh("СИП сымы")).toBe("СИП провод");
    expect(translateKazakh("муфталар")).toBe("муфта");
    expect(translateKazakh("ВВГ кабелі 3х2,5")).toBe("ВВГ кабель 3х2,5");
  });

  it("understands words typed without the Kazakh keyboard", () => {
    expect(foldKazakh("Оқшаулағыш")).toBe("окшаулагыш");
    expect(translateKazakh("ажыраткыш")).toBe("выключатель");
    expect(translateKazakh("кабил")).toBe("кабель");
  });

  it("drops shopping words", () => {
    expect(translateKazakh("кабель бағасы")).toBe("кабель");
    expect(translateKazakh("сым сатып алу")).toBe("провод");
  });

  it("leaves Russian queries and marks alone", () => {
    for (const q of [
      "кабель",
      "трансформаторы",
      "изоляторы шф",
      "болты м8",
      "автомат 16а",
      "ток",
      "ввг 3х2,5",
      "Шайба ШАМ 30/17",
      "vvg",
      "",
    ])
      expect(translateKazakh(q)).toBeNull();
  });
});

describe("Kazakh queries in the catalog search", () => {
  it("finds the same products as the Russian query and says so", () => {
    const r = search(index, "автоматты ажыратқыштар 16А");
    expect(r.ids).toEqual(["a16"]);
    expect(r.correctedQuery).toBe("автоматический выключатель 16А");
    expect(search(index, "СИП сымы").ids).toEqual(["sip"]);
    expect(search(index, "ток трансформаторлары 200/5").ids).toEqual(["tt"]);
    expect(search(index, "окшаулагыш ШС-10").ids).toEqual(["shs"]);
  });

  it("does not take a mark for a Kazakh word", () => {
    expect(search(index, "ШАМ 30/17").ids).toEqual(["sham"]);
    expect(search(index, "шам").ids).toEqual(["lamp"]);
  });

  it("suggests related products when nothing matches every word", () => {
    expect(search(index, "ажыратқыш 999А").ids).toEqual([]);
    const similar = similarProducts(index, "ажыратқыш 999А");
    expect(similar.related).toBe(true);
    expect(similar.ids.slice(0, 2).sort()).toEqual(["a16", "a25"]);
  });
});
