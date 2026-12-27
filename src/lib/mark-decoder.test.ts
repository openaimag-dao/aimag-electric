import { describe, expect, it } from "vitest";

import { decodeMark, searchName } from "./mark-decoder";
import { cableFamilyPage } from "./product-family";
import { productGuides } from "./product-guides";

const meaning = (title: string) => Object.fromEntries(decodeMark(title));

describe("decodeMark", () => {
  it("explains power transformers and calculates the current", () => {
    const rows = meaning("Трансформатор ТМГ 630/6(10)-0,4 У1, Д/Ун-11, У/Ун-0");
    expect(rows["630"]).toContain("630 кВА");
    expect(rows["Ток на стороне 0,4 кВ"]).toContain("около 909 А");
    expect(rows["Ток на стороне 6 и 10 кВ"]).toContain("60,6 и 36,4 А");
    expect(rows["Д/Ун-11, У/Ун-0"]).toBeDefined();
  });

  it("names the type and ratio of current transformers", () => {
    const tol = meaning("Трансформатор тока тип ТОЛ-10, 0,5/10P, 10/15BA, 600/5A");
    expect(tol["ТОЛ"]).toBeDefined();
    expect(tol["10"]).toContain("10 кВ");
    expect(tol["600/5"]).toContain("коэффициент трансформации 120");
    expect(meaning("Трансформаторы тока ТОЛ-10-10/5")["10/5"]).toContain("10 А");
    expect(meaning("Трансформатор тока Т-0,66 100/5А")["0,66"]).toContain("0,66 кВ");
    expect(meaning("Трансформатор ТПЛ 400/5")["400/5"]).toBeDefined();
  });

  it("does not take the insulator load for a voltage", () => {
    expect(meaning("Изолятор ПСД - 70Е")["70"]).toContain("70 кН");
    expect(meaning("Изолятор ШФ-20Г")["20"]).toContain("20 кВ");
    expect(meaning("Изолятор штыревой фарфоровый н/в ТФ-20 (коричневая глазурь)")["20"]).toContain(
      "до 1 кВ"
    );
    expect(meaning("Изолятор ИПУ-10/630-7,5 УХЛ1")["7,5"]).toContain("7,5 кН");
    expect(meaning("Изолятор ИОС-35-500-01 УХЛ1")["500"]).toContain("около 5 кН");
  });

  it("adds reference data only for the exact mark", () => {
    expect(meaning("Стойка железобетонная вибрированная СВ110-3,5 для опор ВЛ")["Вес"]).toContain(
      "1125 кг"
    );
    expect(meaning("Опоры ж-б СВ 105 - 5")["Вес"]).toContain("1180 кг");
    expect(meaning("Стойка СВ105-3")["Вес"]).toBeUndefined();
    expect(meaning("Изолятор ШФ-20Г РОС")["Путь утечки"]).toBe("около 400 мм");
    expect(meaning("Изолятор фарфоровый ШФ-20Г1")["Путь утечки"]).toBeUndefined();
    expect(meaning("Изолятор штыревой фарфоровый в/в ШФ-10Г2")["Вес"]).toBeUndefined();
  });

  it("explains poles and overhead wires", () => {
    expect(meaning("Стойка железобетонная вибрированная СВ164-12 для опор ВЛ")["164"]).toBe(
      "длина 16,4 м"
    );
    expect(meaning("Провод АС-95/16")["Вес"]).toContain("385 кг");
    expect(meaning("АС 50/8,0 ГОСТ ЕКТ")["Вес"]).toContain("195 кг");
    expect(meaning("Провод СИП-4 4×50-0,6/1")["Допустимый ток"]).toContain("195 А");
    expect(meaning("Провод СИП-3 1*70-20")["Допустимый ток"]).toContain("310 А");
  });

  it("explains cables, including Latin look-alike letters", () => {
    const rows = meaning("Кабель  ВВГнг(A)-LS 5х10ok (N, PE) 0,66кВ");
    expect(rows["нг(А)"]).toContain("категория А");
    expect(rows["LS"]).toBeDefined();
    expect(rows["5×10"]).toBe("5 жил сечением 10 мм²");
    expect(rows["0,66"]).toBeDefined();
    expect(meaning("Кабель АВБбШв 3х35+1х16")["1×16"]).toContain("ещё 1 жила");
    expect(meaning("Кабель ВВГЭнг-LS 5х1,5")["ВВГЭ"]).toContain("экран");
  });

  it("stays silent when the name follows no known pattern", () => {
    for (const title of [
      "Изолятор 3х1F",
      "Кабель ВВГ, ВВГнг, ВВГнг-LS, ВВГнг-FRLS 0,66–1 кВ",
      "Кабель медный PVC/CWB/PVC (ВВГ СWB медная проволка оплетка) 25х1 мм2",
      "Трансформатор напряжения НТМИ-10",
      "Контактный бокс CH1-12-150 (номинальный ток 630–1250 А)",
    ])
      expect(decodeMark(title), title).toEqual([]);
  });
});

describe("searchName", () => {
  it("puts the words buyers search for into the title", () => {
    expect(searchName("Трансформатор ТМГ 630/6(10)-0,4 У1, Д/Ун-11, У/Ун-0")).toBe(
      "Трансформатор ТМГ 630 кВА 6(10)/0,4 кВ"
    );
    expect(searchName("Трансформатор сухой ТСЛ-100/6(10)-0,4 У3, У/Zн-11")).toBe(
      "Трансформатор сухой ТСЛ-100 кВА 6(10)/0,4 кВ, У/Zн-11"
    );
    expect(searchName("Стойка железобетонная вибрированная СВ110-3,5 для опор ВЛ")).toBe(
      "Опора ЛЭП, стойка СВ110-3,5 железобетонная"
    );
    expect(searchName("Провод АС 70/11")).toBe("Провод АС 70/11");
  });
});

describe("links from a product", () => {
  it("lead cables and wires to the page of their type", () => {
    const href = (title: string) => cableFamilyPage(title, "kabel-provod")?.href;
    expect(href("Провод СИП-4 4×50-0,6/1")).toBe("/kabeli-sip");
    expect(href("Кабель АВВГ 3*16+1*10 ГОСТ EKT")).toBe("/promyshlennye-kabeli/avvg");
    expect(href("ВВГ 3 х 1,5 0,66 кВ (300) ГОСТ EKT")).toBe("/kabeli-vvg-avvg");
    expect(href("Кабель-канал 100х60")).toBeUndefined();
  });

  it("do not offer the power transformer guide for measuring transformers", () => {
    expect(productGuides("Трансформатор тока Т-0,66 100/5А")[0].href).toContain("schetchika");
    expect(productGuides("Трансформатор напряжения НТМИ-10")).toEqual([]);
    expect(productGuides("Трансформатор ТМГ 630/6(10)-0,4 У1")[0].href).toContain("silovoy");
  });
});
