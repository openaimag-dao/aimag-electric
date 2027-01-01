import { describe, expect, it } from "vitest";

import { hasDoubtfulSpecs, productNote } from "@/config/product-notes";

describe("productNote", () => {
  it.each([
    ["Губка ПН2 100А (Рос)", "zashchita", "Часть предохранителя"],
    ["Предохранитель ПН-2 100А", "zashchita", "Предохранитель с плавкой"],
    ["Катушка управления КМЭ 09A-18A 110V", "kommutatsiya", "Катушка управления"],
    ["Контактор КМИ-11210 12А 220В IEK", "kommutatsiya", "Контактор"],
    ["Кабель-канал 105*50", "kabel-provod", "Кабель-канал"],
    ["Кабель акустический ШВПМ 2*0,25", "kabel-provod", "Акустический"],
    ["Кабель АВВГ 3*16+1*10 ГОСТ", "kabel-provod", "Силовой кабель с алюминиевыми"],
    ["Кабель АКВВГ 19*2,5", "kabel-provod", "Контрольный кабель с алюминиевыми"],
    [
      "Автоматический выключатель постоянного тока ВА47-63DC 1Р-10А",
      "avtomaty",
      "Модульный автоматический выключатель для цепей постоянного",
    ],
    ["Молоток отбойный SDS-MAX CROWN CT18208M", "instrument", "Отбойный"],
    ["Молоток с шариковой головкой CROWN", "instrument", "Ручной молоток"],
    ["Отвертка Torx Tamper T20x100 мм", "instrument", "Отвёртка Torx с отверстием"],
    ["Выключатель нагрузки ВНА-10/630а", "kommutatsiya", "Высоковольтный"],
    [
      "Выключатель нагрузки с видимым разрывом ВН32-63 1Р-40А",
      "kommutatsiya",
      "Модульный выключатель",
    ],
    ["Оконцеватель PG-16", "kabelnaya-armatura", "Кабельный ввод"],
    ["Оконцеватель Е1008", "kabelnaya-armatura", "Трубчатый наконечник"],
  ])("%s", (title, category, start) => {
    expect(productNote(title, category)?.startsWith(start)).toBe(true);
  });

  it("says nothing about items whose purpose is not confirmed", () => {
    expect(productNote("MD5 40x4", "kommutatsiya")).toBeUndefined();
    expect(productNote("MS828 BLACK", "kommutatsiya")).toBeUndefined();
    expect(productNote("Лента ПВХ-Л 400мм", "kabelnaya-armatura")).toBeUndefined();
    expect(productNote("Товар", "no-such-category")).toBeUndefined();
  });
});

describe("hasDoubtfulSpecs", () => {
  it.each([
    ["Кабель-канал 105*50", "kabel-provod"],
    ["UTP Cat 5e PE 4x2xAWG 24/1 8*0.48", "kabel-provod"],
    ["Кабель ВВГ 3*50+1*25 (NYM) NN", "kabel-provod"],
    ["Выключатель автоматический В98 341810 50А", "avtomaty"],
    ["Контактор AL LE1 D805LL M7 АКЦИЯ", "kommutatsiya"],
    ["Реле тепловое РТЭ-1314 7-10А", "kommutatsiya"],
    ["Трансформатор силовой масляный ТМ 25–2500 кВА (с расширителем)", "transformatory"],
  ])("leaves the parameters of %s out", (title, category) => {
    expect(hasDoubtfulSpecs(title, category)).toBe(true);
  });

  it.each([
    ["ВВГ 2х1,5 0,66 кВ (300) ГОСТ EKT", "kabel-provod"],
    ["ВА 98 340010 63Н 25А", "avtomaty"],
    ["CJX2-100А", "kommutatsiya"],
    ["Трансформатор масляный ТМГ 100/6(10)-0,4 У1", "transformatory"],
  ])("keeps the parameters of %s", (title, category) => {
    expect(hasDoubtfulSpecs(title, category)).toBe(false);
  });

  it("does not say that a breaker with an RCD lacks overload protection", () => {
    for (const title of ["Автомат WSB2LE-32 c УЗО 10А", "Авт УЗО АД12  2п 32А"])
      expect(productNote(title, "avtomaty")).toContain("перегрузке и коротком замыкании");
    expect(productNote("УЗО ВД63 2Р 16А 30мА", "avtomaty")).toContain("ставят автомат");
  });
});
