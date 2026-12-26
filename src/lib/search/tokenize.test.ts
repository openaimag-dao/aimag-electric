import { describe, expect, it } from "vitest";

import {
  editDistance,
  switchLayout,
  tokenize,
  tokenStrings,
  transliterate,
} from "@/lib/search/tokenize";

describe("tokenize", () => {
  it("unifies separators, decimals and spacing in cross-sections", () => {
    for (const q of ["3х2.5", "3*2,5", "3 x 2,5", "3×2,5", "3 Х 2.5"]) {
      expect(tokenStrings(q)).toEqual(["3×2.5"]);
    }
  });

  it("glues units to numbers and normalizes them", () => {
    expect(tokenStrings("16А")).toEqual(["16а"]);
    expect(tokenStrings("16 А")).toEqual(["16а"]);
    expect(tokenStrings("16a")).toEqual(["16а"]);
    expect(tokenStrings("30 mA")).toEqual(["30ма"]);
    expect(tokenStrings("2,5 мм2")).toEqual(tokenStrings("2.5мм²"));
    expect(tokenStrings("0,66кВ")).toEqual(["0.66кв"]);
    expect(tokenStrings("3P")).toEqual(tokenStrings("3Р"));
    expect(tokenStrings("2п")).toEqual(["2p"]);
  });

  it("reads ВА glued to a number as volt-amperes, a separate ВА as the breaker series", () => {
    expect(tokenStrings("10/15ВА")).toEqual(["10", "15ва"]);
    expect(tokenStrings("ВА 57-630")).toEqual(["ва", "57", "630"]);
  });

  it("ignores hyphens, dots and case in marks", () => {
    expect(tokenStrings("СИП-2")).toEqual(tokenStrings("сип2"));
    expect(tokenStrings("ВА47-29")).toEqual(tokenStrings("ВА 47 29"));
    expect(tokenStrings("АВТ.ВЫКЛ.")).toEqual(tokenStrings("авт выкл"));
    expect(tokenStrings("ВВГнг(А)-LS")).toEqual(["ввг", "нг", "а", "ls"]);
    expect(tokenStrings("ВВГнг")).toEqual(tokenStrings("ВВГ нг"));
    expect(tokenStrings("Ёмкость")).toEqual(["емкость"]);
  });

  it("keeps whole marks distinct (ВВГ ≠ АВВГ)", () => {
    expect(tokenStrings("АВВГ")).toEqual(["аввг"]);
    expect(tokenStrings("КВВГ")).toEqual(["кввг"]);
  });

  it("merges a trip curve with its current", () => {
    expect(tokenStrings("ВА47-29 C16")).toContain("c16");
    expect(tokenStrings("С 25")).toEqual(["c25"]);
  });
});

describe("layout / transliteration", () => {
  it("switches an English-layout typing to Russian", () => {
    expect(switchLayout("dduu")).toBe("ввгг");
    expect(switchLayout("ввг")).toBeNull();
  });
  it("transliterates Latin marks", () => {
    expect(transliterate("vvg")).toBe("ввг");
    expect(transliterate("sip")).toBe("сип");
    expect(transliterate("uzo")).toBe("узо");
  });
  it("bounded edit distance", () => {
    expect(editDistance("кабль", "кабель")).toBe(1);
    expect(editDistance("кабеьл", "кабель")).toBe(1);
    expect(editDistance("кабель", "провод")).toBe(2);
  });
});

describe("units inside model codes", () => {
  it("a letter after digits inside a code is not a unit", () => {
    const t = tokenize("Выключатель HGN16A3BM2C2S251 1600А").map((x) => x.t);
    expect(t).not.toContain("16а");
    expect(t).toContain("1600а");
    // a unit written apart still glues
    expect(tokenize("16 А").map((x) => x.t)).toEqual(["16а"]);
    expect(tokenize("автомат 16а").map((x) => x.t)).toEqual(["автомат", "16а"]);
  });
});

describe("numbers inside model codes", () => {
  it("keep a digit-letter-digit run whole", () => {
    const t = tokenize("HGN16A3BM2C2S251").map((x) => x.t);
    expect(t).not.toContain("16");
    expect(t).not.toContain("16а");
    // the same code typed as a query tokenizes the same way
    expect(tokenize("hgn16a3").map((x) => x.t)).toEqual(t.slice(0, 2));
  });
});
