import { describe, expect, it } from "vitest";

import { pickExample } from "./example-photo-match";

const c = (title: string, popularity = 0) => ({ title, url: `/${title}.webp`, popularity });

describe("pickExample", () => {
  it("rejects a same-type item that is a different thing", () => {
    expect(
      pickExample("Датчик обнаружения оптического излучения вспышки дуги ZDZ-220", [
        c("Датчик температуры (temperature sensor)"),
      ])
    ).toBeNull();
    expect(pickExample("Реле времени кварцевое АТС-2", [c("Фотореле LUX-01")])).toBeNull();
    expect(pickExample("Изолятор 3х1F", [c("Пластина для крепления изолятора ИП-10")])).toBeNull();
  });

  it("takes the closest title, then the most popular", () => {
    expect(
      pickExample("Реле времени кварцевое АТС-2", [
        c("Реле промежуточное РП-21", 9),
        c("Реле времени РВ-01", 1),
      ])?.title
    ).toBe("Реле времени РВ-01");
    expect(
      pickExample("Изолятор 3х1F", [c("Изолятор ШС-10", 1), c("Изолятор ИОР-10", 5)])?.title
    ).toBe("Изолятор ИОР-10");
  });

  it("matches a model family", () => {
    expect(
      pickExample("Клемма WAGO-282-821 WURTK/S", [c("Клеммник измерительный WURTK/S")])?.title
    ).toBe("Клеммник измерительный WURTK/S");
  });
});
