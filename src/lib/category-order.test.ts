import { describe, expect, it } from "vitest";

import { sortCategories } from "@/lib/category-order";

describe("sortCategories", () => {
  it("orders categories alphabetically (Russian), the same for menu and filter", () => {
    const titles = [
      "Щиты и корпуса",
      "Автоматические выключатели",
      "Кабельная арматура",
      "Кабель и провод",
      "Арматура СИП",
      "Крепёж",
    ];
    expect(sortCategories(titles.map((title) => ({ title }))).map((c) => c.title)).toEqual([
      "Автоматические выключатели",
      "Арматура СИП",
      "Кабель и провод",
      "Кабельная арматура",
      "Крепёж",
      "Щиты и корпуса",
    ]);
  });
});
