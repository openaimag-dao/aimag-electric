import { describe, expect, it } from "vitest";

import { isSubstitute, rankBySimilarity, similarity } from "@/lib/product-similarity";

const breaker = (title: string, attrs: Record<string, string | number>, popularity = 0) => ({
  title,
  categorySlug: "avtomaty",
  attrs,
  popularity,
});

describe("product similarity", () => {
  const rcd = breaker("УЗО 63А 30мА", {
    catalogType: "Дифавтомат",
    ratedCurrent: 63,
    leakageCurrent: 30,
  });

  it("ranks the same type and rating above popular but unrelated breakers", () => {
    const pool = [
      breaker(
        "Выкатной 3200А",
        { catalogType: "Воздушный автоматический выключатель", ratedCurrent: 3200 },
        100
      ),
      breaker(
        "1P 20А",
        { catalogType: "Автоматический выключатель модульный", ratedCurrent: 20, poles: 1 },
        90
      ),
      breaker("УЗО 40А 30мА", { catalogType: "Дифавтомат", ratedCurrent: 40, leakageCurrent: 30 }),
      breaker("УЗО 63А 30мА другой", {
        catalogType: "Дифавтомат",
        ratedCurrent: 63,
        leakageCurrent: 30,
      }),
    ];
    expect(rankBySimilarity(rcd, pool).map((p) => p.title)).toEqual([
      "УЗО 63А 30мА другой",
      "УЗО 40А 30мА",
      "1P 20А",
      "Выкатной 3200А",
    ]);
  });

  it("offers as a substitute only the same type with a close main rating", () => {
    const same = breaker("УЗО 50А", {
      catalogType: "Дифавтомат",
      ratedCurrent: 50,
      leakageCurrent: 30,
    });
    const small = breaker("УЗО 16А", {
      catalogType: "Дифавтомат",
      ratedCurrent: 16,
      leakageCurrent: 30,
    });
    const other = breaker("Автомат 63А", {
      catalogType: "Автоматический выключатель модульный",
      ratedCurrent: 63,
    });
    expect(isSubstitute(similarity(rcd, same))).toBe(true);
    expect(isSubstitute(similarity(rcd, small))).toBe(false);
    expect(isSubstitute(similarity(rcd, other))).toBe(false);
  });

  it("compares cable by cross-section, not only by mark", () => {
    const cable = {
      categorySlug: "kabel-provod",
      material: "Алюминий",
      cores: 5,
      crossSection: 4,
      attrs: { catalogType: "Кабель бронированный", cableMark: "АВБбШв" },
    };
    const big = { ...cable, cores: 4, crossSection: 185 };
    expect(isSubstitute(similarity(cable, big))).toBe(false);
    expect(similarity(cable, { ...cable }).distance).toBe(0);
  });
});
