import { describe, expect, it } from "vitest";

import {
  capTypes,
  classifyType,
  extractParams,
  genericType,
  parseCableMark,
} from "@/lib/catalog-taxonomy";
import { checkBrand, checkProduct } from "@/lib/catalog-quality-rules";

describe("classifyType", () => {
  it("classifies breakers by family", () => {
    expect(classifyType("Авт.выкл.ВА47-29 2Р 63А", "avtomaty").type).toBe(
      "Автоматический выключатель модульный"
    );
    expect(classifyType("Автоматический выключатель 3Р 630А", "avtomaty").type).toBe(
      "Автоматический выключатель силовой"
    );
    expect(classifyType("Авт УЗО АД12 2п 32А", "avtomaty").type).toBe("Дифавтомат");
    expect(classifyType("УЗО ВД1-63-0.4 C32", "avtomaty").type).toBe("УЗО");
  });
  it("never turns a numeric code into a type", () => {
    expect(genericType("10205 ЩИТОК О/У")).toBe("Щиток");
    expect(classifyType("10205 ЩИТОК О/У", "shchity-korpusa").type).toBe("Щиток");
  });
  it("names products that used to fall into «Прочее»", () => {
    const cases: [string, string, string][] = [
      ["ПТ-1,1-10-31,5А (55*410)", "zashchita", "Предохранитель"],
      ["AM 75-A 100/5", "kip", "Амперметр"],
      ["АВР 100A NXZM 125S/3B CHINT", "kommutatsiya", "Устройство АВР"],
      ["Пост кнопочный ПКЕ 212-1 IP54, 10А", "kommutatsiya", "Кнопка и пост управления"],
      ["UTP Cat 5e PE 4x2xAWG 24/1", "kabel-provod", "Витая пара (UTP, FTP)"],
      ["Хомут нейлоновый 2,5*100мм, белый", "kabelnaya-armatura", "Хомут и стяжка"],
      ["Бокорезы CROWN CPHPL-DCA06", "instrument", "Плоскогубцы, бокорезы, клещи"],
      ["Болты М-6* 45", "krepezh", "Болт"],
      ["Щётка дисковая по металлу 180", "instrument", "Диски, круги, щётки"],
      ["Основание для промежуточного реле PYF14A", "zashchita", "Реле"],
      ["Губка ПН2 100А (Рос)", "zashchita", "Держатель и основание предохранителя"],
      ["Трансформатор тока наружной установки LB6-35кВ", "vysokovoltnoe", "Трансформатор тока"],
      ["Батареи стартерные свинцово-кислотные 6СТ-75 VL", "osveshchenie", "Аккумуляторная батарея"],
    ];
    for (const [title, category, type] of cases)
      expect(classifyType(title, category).type).toBe(type);
  });
  it("falls back to the first word when no refinement matches", () => {
    expect(classifyType("Молоток слесарный 500 г", "instrument").type).toBe("Молоток");
  });
  it("caps generic types and merges word forms", () => {
    const map = capTypes(["Шина", "Шины", "Шина", "Болт", "Болт", "Уникум"], 30);
    expect(map.get("Шины")).toBe("Шина");
    expect(map.get("Уникум")).toBe("Прочее");
  });
  it("keeps named types apart and never drops them for being rare", () => {
    const map = capTypes(["Трансформатор тока", "Трансформатор напряжения", "Уникум"], 30);
    expect(map.get("Трансформатор тока")).toBe("Трансформатор тока");
    expect(map.get("Трансформатор напряжения")).toBe("Трансформатор напряжения");
    expect(map.get("Уникум")).toBe("Прочее");
  });
});

describe("extractParams", () => {
  it("reads breaker parameters", () => {
    expect(
      extractParams("Автоматический выключатель ВА47-63 3Р-32А 6КА", "avtomaty")
    ).toMatchObject({
      ratedCurrent: 32,
      poles: 3,
      breakingCapacity: 6,
    });
    expect(extractParams("Автомат ВА47-29-0.4 C16", "avtomaty")).toMatchObject({
      curve: "C",
      ratedCurrent: 16,
    });
    expect(extractParams("Авт УЗО АД14 4п 32А 30мА", "avtomaty")).toMatchObject({
      leakageCurrent: 30,
      poles: 4,
    });
  });
  it("reads cable mark, material, cores × section", () => {
    expect(extractParams("Кабель ВВГнг(А)-LS 3×2,5", "kabel-provod")).toMatchObject({
      cableMark: "ВВГ",
      execution: "нг-LS",
      material: "Медь",
      cores: 3,
      crossSection: 2.5,
    });
    expect(parseCableMark("Кабель АВВГ 2×2,5")?.mark).toBe("АВВГ");
    expect(extractParams("Провод СИП-2 4×16", "kabel-provod")).toMatchObject({
      cableMark: "СИП-2",
      material: "Алюминий",
    });
  });
  it("reads transformer power and voltage", () => {
    expect(extractParams("Трансформатор ТМГ 400/6(10)-0,4 У1", "transformatory")).toMatchObject({
      power: 400,
      voltage: 10,
    });
  });
});

describe("extractParams by category", () => {
  const cases: [string, string, Record<string, unknown>][] = [
    ["krepezh", "Болт DIN 933 Galvanized кл 5,8 М6х8х16", { thread: "М6", length: 16 }],
    ["krepezh", "Болт DIN 933/931 M10 x 130mm", { thread: "М10", length: 130 }],
    ["krepezh", "Шпилька DIN975 30*1000 (уп-3 шт)", { thread: "М30" }],
    ["shiny-metall", "Шина медная ШМТ М1 4х40", { busSize: "4×40", material: "Медь" }],
    ["shiny-metall", "Шина алюм.АД31Т 10х120х4000", { busSize: "10×120", material: "Алюминий" }],
    ["zashchita", "Предохранитель-ППН-33 160/100А габарит 00", { ratedCurrent: 100 }],
    ["kip", "Амперметр ЭП-75 300/5А", { currentRatio: "300/5" }],
    ["transformatory", "Трансформатор тока Т-0,66-1-0,5-5ВА-300/5 У3", { currentRatio: "300/5" }],
    ["shchity-korpusa", "Бокс ЩРВ-П-36 модулей IP41", { modules: 36, ipRating: "IP41" }],
    ["kabelnaya-armatura", "Наконечник медный луженый ТМЛ 185-16", { crossSection: 185 }],
    ["kabelnaya-armatura", "Термоусадочная трубка ТУТ 16/8 черная", { shrinkSize: "16/8" }],
  ];
  it.each(cases)("%s: %s", (slug, title, expected) => {
    expect(extractParams(title, slug)).toMatchObject(expected);
  });
  it("does not read a current from an «А» inside a model code", () => {
    const amps = (title: string, slug = "kommutatsiya") => extractParams(title, slug).ratedCurrent;
    expect(amps("Рубильник ВР 250А ВР32-35А70220 (ПЕРЕКИДНОЙ)")).toBe(250);
    expect(amps("Рубильник ВР32-35А31220 250А")).toBe(250);
    expect(amps("Воздушный автоматический выключатель HGN12A3BM2C2S254K", "avtomaty")).toBe(
      undefined
    );
    expect(amps("Контакты дополнительные мгновенного дейсвия НО+НЗ GZ1AN11")).toBeUndefined();
    expect(amps("Дополнительный контакт AL LA1 DN20 АКЦИЯ")).toBeUndefined();
    expect(amps("Разъединитель РЛНД-1-10ІІ/ 400-УХЛ1 с приводом ПРНЗ-10 AL ЩК")).toBeUndefined();
    expect(extractParams("Контактор AL LE1 D805LL M7 АКЦИЯ", "kommutatsiya")).toEqual({});
    // Still read: "AC" after the number, a dot before it, a curve letter glued to it.
    expect(amps("Контактор iPower CJX2-D32 AC 220V 1HO")).toBe(32);
    expect(amps("Автомат   ВА 57-35 .250А", "avtomaty")).toBe(250);
    expect(extractParams("Автомат  ВА88-29 1р С20А", "avtomaty")).toMatchObject({
      ratedCurrent: 20,
      poles: 1,
    });
    expect(extractParams("Авт. выкл.1P 16 A, C 30мА (блок УЗО)", "avtomaty")).toMatchObject({
      curve: "C",
      ratedCurrent: 16,
    });
  });
  it("does not invent values from ranges and catalogue numbers", () => {
    expect(extractParams("Реле тепловое РТЭ-1314 7-10А", "zashchita").ratedCurrent).toBeUndefined();
    expect(extractParams("Панель ПУ для 3 фаз 41883 модул TDM", "shchity-korpusa").modules).toBe(
      undefined
    );
    expect(
      extractParams("Трансформатор тока ТОЛ-10, 0,5/10Р, 10/15ВА, 400/5А", "transformatory")
        .currentRatio
    ).toBe("400/5");
  });
});

describe("quality rules", () => {
  const base = { sku: "X", categorySlug: "kabel-provod", brand: "Севкабель" };
  it("flags the audit findings", () => {
    const rules = (p: Parameters<typeof checkProduct>[0]) => checkProduct(p).map((i) => i.rule);
    expect(
      rules({ ...base, title: "Кабель АВВГ 2×2,5", material: "Алюминий", voltage: 10 })
    ).toContain("lv-mark-voltage");
    expect(
      rules({ ...base, title: "Провод СИП-2 1×1,5", material: "Медь", crossSection: 1.5 })
    ).toEqual(expect.arrayContaining(["sip-copper", "sip-section"]));
    expect(rules({ ...base, title: "Провод ПВ-3 1×6", material: "Алюминий" })).toContain(
      "mark-material"
    );
    expect(rules({ ...base, title: "Кабель ВВГ 3×2,5", cores: 2, crossSection: 2.5 })).toContain(
      "title-cores"
    );
    expect(
      rules({
        ...base,
        title: "Кабель ВВГ 3×2,5",
        material: "Медь",
        cores: 3,
        crossSection: 2.5,
        voltage: 0.66,
      })
    ).toEqual([]);
  });
  it("flags brand typos and directory misses", () => {
    expect(checkBrand({ name: "Ниcentr", origin: "РФ" })[0].rule).toBe("brand-mixed-script");
    expect(checkBrand({ name: "IEK", origin: "Москва, РФ" })[0].rule).toBe("brand-origin");
    expect(
      checkProduct({ ...base, title: "Изолятор", brand: "Ниled" }, new Set(["IEK"])).map(
        (i) => i.rule
      )
    ).toEqual(["brand-mixed-script", "brand-unknown"]);
  });
});

describe("арматура СИП", () => {
  it.each([
    ["Кронштейн CS 1500 для поддерживающего зажима СИП", "Кронштейн"],
    ["Зажим анкерный РА 1500", "Зажим анкерный"],
    ["Зажим ответвительный прокалывающий Р4Х-150 (35-150; 35-150)", "Зажим прокалывающий"],
    ["Зажим поддерживающий PS 1500 для СИП", "Зажим поддерживающий и подвеска"],
    ["Комплект промежуточной подвески ES 1500 для СИП", "Зажим поддерживающий и подвеска"],
    ["Армат.спец. на СИП подвес GMC.GOC-3", "Зажим поддерживающий и подвеска"],
    ["Гильза соединительная  MJPT 70", "Гильза изолированная"],
    ["Наконечник изолированный CPTAU 50 для СИП", "Наконечник изолированный"],
    ["Скрепа NC 20 для монтажной ленты 20 мм", "Лента, скрепа, бугель"],
    ["Бугель NB 20 для монтажной ленты 20 мм", "Лента, скрепа, бугель"],
    ["Колпачок изолирующий CE 6-35 для СИП", "Колпачок и хомут"],
    ["Хомут стяжной E 778 для СИП", "Колпачок и хомут"],
  ])("%s → %s", (title, type) => {
    expect(classifyType(title, "armatura-sip").type).toBe(type);
  });
});
