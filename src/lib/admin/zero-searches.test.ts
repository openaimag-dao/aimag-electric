import { describe, expect, it } from "vitest";
import { groupZeroSearches, zeroSearchKey } from "./zero-searches";

const at = (day: number) => new Date(Date.UTC(2026, 11, day));

describe("zeroSearchKey", () => {
  it("ignores case, extra spaces and quotes", () => {
    expect(zeroSearchKey("  «Зажим  СОАС-120-3» ")).toBe("зажим соас-120-3");
  });
});

describe("groupZeroSearches", () => {
  it("counts repeats and keeps the latest spelling and page", () => {
    const groups = groupZeroSearches([
      { query: "СВС-50", page: "/catalog", createdAt: at(28) },
      { query: "мастика", page: "/", createdAt: at(27) },
      { query: "свс-50 ", page: "/", createdAt: at(22) },
    ]);
    expect(groups).toEqual([
      { query: "СВС-50", count: 2, lastAt: at(28), page: "/catalog" },
      { query: "мастика", count: 1, lastAt: at(27), page: "/" },
    ]);
  });

  it("puts the more frequent query first, then the more recent one", () => {
    const groups = groupZeroSearches([
      { query: "а", page: null, createdAt: at(28) },
      { query: "б", page: null, createdAt: at(27) },
      { query: "б", page: null, createdAt: at(26) },
      { query: "в", page: null, createdAt: at(25) },
    ]);
    expect(groups.map((g) => g.query)).toEqual(["б", "а", "в"]);
  });

  it("drops empty queries and structured-data placeholders", () => {
    const groups = groupZeroSearches([
      { query: "{search_term_string}", page: null, createdAt: at(1) },
      { query: "   ", page: null, createdAt: at(1) },
    ]);
    expect(groups).toEqual([]);
  });
});
