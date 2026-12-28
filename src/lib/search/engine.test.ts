import { describe, expect, it } from "vitest";

import {
  buildSearchIndex,
  search,
  similarProducts,
  type SearchDocInput,
} from "@/lib/search/engine";
import { DEFAULT_SYNONYM_GROUPS } from "@/config/search-synonyms";

const doc = (
  id: string,
  title: string,
  extra: string[] = [],
  inStock = true,
  sku = `ART-${id.length}${id.charCodeAt(0)}`
): SearchDocInput => ({
  id,
  sku,
  title,
  extra,
  inStock,
  popularity: 0,
});

const products: SearchDocInput[] = [
  doc("vvg325", "Кабель ВВГнг(А)-LS 3×2,5", ["Кабель и провод"]),
  doc("avvg325", "Кабель АВВГ 3×2,5", ["Кабель и провод"]),
  doc("vvg315", "ВВГ 3 х 1,5 0,66 кВ (300) ГОСТ EKT", ["Кабель и провод"]),
  doc("kg", "Кабель КГ 3×2,5", ["Кабель и провод"]),
  doc("a16", "Автомат ВА47-29-0.4 C16", ["Автоматические выключатели"]),
  doc("a16b", "Авт.выкл.1Р 16А х-ка С ВА-101 4,5кА", ["Автоматические выключатели"], false),
  doc("a25", "Автоматический выключатель 3Р 25А", ["Автоматические выключатели"]),
  doc("uzo", "Авт УЗО АД14 4п 32А 30мА", ["Автоматические выключатели"]),
  doc("cjx", "Магнитный пускатель (Контактор) CJX2-1210", ["Коммутационная аппаратура"]),
  doc("km", "Контактор КМИ-11210 12А", ["Коммутационная аппаратура"]),
  doc("sip", "Провод СИП-2 4×16", ["Кабель и провод"]),
  doc("ptm73", "Звено промежуточное ПТМ-7-3", ["Изоляторы и линейная арматура"]),
  doc("ptm123", "Звено промеж. ПТМ-12-3", ["Изоляторы и линейная арматура"]),
  doc("u1", "Ушко У1-7-16", ["Изоляторы и линейная арматура"]),
  doc("ps120", "Изолятор стеклянный ПС-120Б (212W)", ["Изоляторы и линейная арматура"]),
  doc("sku", "Кабель АВВГ 2×2,5", [], true, "KAB-1002"),
  doc("sku2", "Кабель АВВГ 2×25", [], true, "KAB-10021"),
  doc("tt", "Трансформатор тока Т-0,66-1-0,5-5ВА-300/5 У3", ["Трансформаторы"]),
];
const index = buildSearchIndex(products, DEFAULT_SYNONYM_GROUPS);
const ids = (q: string) => search(index, q).ids;

describe("search engine", () => {
  it("finds sizes while the last number is still being typed", () => {
    expect(ids("ввг 3х2")).toContain("vvg325");
    expect(ids("ввг 3х")).toEqual(expect.arrayContaining(["vvg325", "vvg315"]));
    expect(ids("ввг 3")).toEqual(expect.arrayContaining(["vvg325", "vvg315"]));
    // the exact size still comes first, and a finished size stays exact
    expect(ids("ввг 3х1,5")[0]).toBe("vvg315");
    expect(ids("ввг 3х2,5")).not.toContain("vvg315");
  });

  it("a typo in a synonym phrase still ranks the meant products first (автамат)", () => {
    const r = ids("автамат");
    expect(r.slice(0, 4).sort()).toEqual(["a16", "a16b", "a25", "uzo"].sort());
    // "5ВА" is volt-amperes, not the ВА breaker series
    expect(r).not.toContain("tt");
    expect(ids("автомат")).not.toContain("tt");
  });

  it("автомат 16А finds 16 A breakers (curve notation too), not 25 A", () => {
    const r = ids("автомат 16А");
    expect(r.slice(0, 2).sort()).toEqual(["a16", "a16b"]);
    expect(r).not.toContain("a25");
    expect(ids("автомат 16a")).toEqual(r);
  });

  it("«Авт.выкл.» and «Автоматический выключатель» count as the word «автомат»", () => {
    const pop = (d: SearchDocInput, popularity: number) => ({ ...d, popularity });
    const idx = buildSearchIndex(
      [
        doc("motor", "Автомат защ.двигат. 3P 10-16А Z-MS-16/3 Moeller"),
        pop(doc("va101", "Авт.выкл.3Р 16А х-ка С ВА-101 4,5кА"), 5),
        pop(doc("am1", "Автоматический выключатель AM1-63L 3P 16A (VA98)"), 3),
        pop(doc("kgcu", "Кабель медный КГ 3×2,5"), 9),
        doc("vvg", "Кабель ВВГнг 3×2,5"),
      ],
      DEFAULT_SYNONYM_GROUPS
    );
    // same weight as the literal word, so popularity decides
    expect(search(idx, "автомат 16а").ids.slice(0, 3)).toEqual(["va101", "am1", "motor"]);
    // other members of a group stay below a literal match
    expect(search(idx, "ввг 3х2,5").ids[0]).toBe("vvg");
  });

  it("a model code with «16A» inside is not a 16 А breaker", () => {
    const idx = buildSearchIndex(
      [
        doc("hgn", "Воздушный автоматический выключатель HGN16A3BM2C2S251LAAABAEAGAMAQAW 1600А"),
        doc("va", "Автомат ВА47-63 3Р-16А"),
      ],
      DEFAULT_SYNONYM_GROUPS
    );
    expect(search(idx, "автомат 16а").ids).toEqual(["va"]);
    expect(search(idx, "HGN16A3").ids).toEqual(["hgn"]);
    expect(search(idx, "1600а").ids).toEqual(["hgn"]);
  });

  it("poles match exactly: «1п» does not find a 3P breaker through the «1» of «AM1»", () => {
    const idx = buildSearchIndex(
      [
        doc("am1", "Автоматический выключатель AM1-63L 3P 16A (VA98)"),
        doc("p1", "Автоматический выключатель ВА47-63 1Р-16А"),
        doc("p3", "Автоматический выключатель ВА47-63 3Р-16А"),
      ],
      DEFAULT_SYNONYM_GROUPS
    );
    expect(search(idx, "автомат 1п 16а").ids).toEqual(["p1"]);
    expect(search(idx, "автомат 3р 16а").ids.sort()).toEqual(["am1", "p3"]);
  });

  it("in-stock wins a tie", () => {
    const r = ids("автомат 16А");
    expect(r.indexOf("a16")).toBeLessThan(r.indexOf("a16b"));
  });

  it("compares marks as whole words: ввг 3*2,5 → ВВГ first, never АВВГ", () => {
    const r = ids("ввг 3*2,5");
    expect(r[0]).toBe("vvg325");
    expect(r).not.toContain("avvg325");
    expect(ids("ВВГ 3х2.5")[0]).toBe("vvg325");
  });

  it("falls back to transliteration / layout with a corrected query", () => {
    const vvg = search(index, "vvg");
    expect(vvg.correctedQuery).toBe("ввг");
    expect(vvg.ids).toContain("vvg325");
    const dduu = search(index, "dduu");
    expect(dduu.correctedQuery).toBe("ввг");
    expect(dduu.ids).toContain("vvg325");
  });

  it("tolerates one typo in a long word", () => {
    expect(ids("кабль ввг")[0]).toBe("vvg325");
  });

  it("uses synonyms: пускатель → контакторы, узо 30ма", () => {
    expect(ids("пускатель")).toEqual(expect.arrayContaining(["cjx", "km"]));
    expect(ids("узо 30ма")).toEqual(["uzo"]);
  });

  it("сип2 4х16 matches СИП-2 4×16", () => {
    expect(ids("сип2 4х16")).toEqual(["sip"]);
  });

  it("an exact article returns exactly one product; a prefix ranks first", () => {
    expect(search(index, "KAB-1002")).toMatchObject({ ids: ["sku"], exactSku: true });
    expect(ids("kab 1002")[0]).toBe("sku");
  });

  it("finds the mark when the description differs from the catalog's wording", () => {
    expect(search(index, "звено монтажное птм-7-3")).toEqual({
      ids: ["ptm73"],
      correctedQuery: "птм-7-3",
      exactSku: false,
    });
    expect(ids("звено птм-12-3 монтажное")).toEqual(["ptm123"]);
    expect(ids("ушко у1-7-16 однолапчатое")).toEqual(["u1"]);
    expect(ids("изолятор линейный подвесной тарельчатый стеклянный пс120б")).toEqual(["ps120"]);
    expect(ids("муфта соединительная KAB-1002")).toEqual(["sku"]);
  });

  it("never swaps the mark, size or brand for another one", () => {
    expect(ids("звено монтажное птм-16-3")).toEqual([]);
    expect(ids("зажим соединительный для грозотроса свс-50")).toEqual([]);
    expect(ids("гибкий кабель ввг 2х25")).toEqual([]); // only АВВГ 2×25 exists
    expect(ids("кабель апвббшв силовой 3х2,5")).toEqual([]);
    expect(ids("автомат schneider модульный 16а")).toEqual([]);
    expect(ids("розетка накладная 16а")).toEqual([]); // a rating alone is not a mark
  });

  it("ranks the mark with the same number order first, even when out of stock", () => {
    const own = buildSearchIndex(
      [
        doc("pgn35", "Зажим поддерживающий ПГН-3-5"),
        doc("pgn53", "Зажим поддерживающий ПГН-5-3(прокладкаЖ)", [], false),
      ],
      []
    );
    expect(search(own, "зажим поддерживающий пгн-5-3").ids).toEqual(["pgn53", "pgn35"]);
    expect(search(own, "пгн 5 3").ids).toEqual(["pgn53", "pgn35"]);
    expect(search(own, "пгн-3-5").ids).toEqual(["pgn35", "pgn53"]);
  });

  it("nonsense finds nothing but still offers similar products", () => {
    expect(ids("абракадабра")).toEqual([]);
    const fallback = similarProducts(index, "абракадабра", 4);
    expect(fallback.ids).toHaveLength(4);
    expect(fallback.related).toBe(false);
  });

  it("similar products sharing a word with the query are flagged as related", () => {
    const similar = similarProducts(index, "контактор абракадабра", 4);
    expect(similar.related).toBe(true);
    expect(similar.ids.length).toBeGreaterThan(0);
  });
});
