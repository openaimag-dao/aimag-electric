import { describe, expect, it } from "vitest";

import {
  currentOf,
  fitsProduct,
  metalOf,
  pickFitting,
  sipSectionRange,
  voltageOf,
} from "./cross-sell-fit";

const base = {
  availability: "in_stock",
  price: 100,
  popularity: 0,
  voltage: null,
  crossSection: null,
};
const cable = { ...base, slug: "vvg-3x2-5", crossSection: 2.5 };

describe("cross-sell fit", () => {
  it("drops high-voltage items for a low-voltage cable", () => {
    expect(fitsProduct(cable, { ...base, slug: "opn-10", voltage: 10 })).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "t-066", voltage: 0.66 })).toBe(true);
  });

  it("drops lugs of a far-off section and keeps unknown ones", () => {
    expect(fitsProduct(cable, { ...base, slug: "ta-16", crossSection: 16 })).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "ta-2-5", crossSection: 2.5 })).toBe(true);
    expect(fitsProduct(cable, { ...base, slug: "clip" })).toBe(true);
  });

  it("keeps high-voltage pairs for a high-voltage product", () => {
    const insulator = { ...base, slug: "ios-10", voltage: 10 };
    expect(fitsProduct(insulator, { ...base, slug: "opn-10", voltage: 10 })).toBe(true);
    expect(fitsProduct(insulator, { ...base, slug: "va-04", voltage: 0.4 })).toBe(false);
  });

  it("puts in-stock, priced, nearest-section items first", () => {
    const picked = pickFitting(
      cable,
      [
        { ...base, slug: "far", crossSection: 4, popularity: 9 },
        { ...base, slug: "near", crossSection: 2.5 },
        { ...base, slug: "out", crossSection: 2.5, availability: "out_of_stock", popularity: 99 },
      ],
      2
    );
    expect(picked.map((p) => p.slug)).toEqual(["near", "far"]);
  });

  it("reads voltage from the name when the attribute is empty", () => {
    expect(voltageOf({ ...base, slug: "a", title: "Разрядник ОПН напр. 10000В HY5WS-17/50" })).toBe(
      10
    );
    expect(voltageOf({ ...base, slug: "b", title: "Выключатель ВНР-10 кВ" })).toBe(10);
    expect(voltageOf({ ...base, slug: "c", title: "Трансформатор Т-0,66 кВ" })).toBe(0.66);
    expect(voltageOf({ ...base, slug: "d", title: "Наконечник ТА 16-8" })).toBeNull();
    expect(
      fitsProduct(cable, { ...base, slug: "opn", title: "Разрядник ОПН напр. 10000В HY5WS-17/50" })
    ).toBe(false);
  });

  it("drops lugs of unknown size and zero-priced items", () => {
    const sleeve = {
      ...base,
      slug: "ga",
      title: "Гильза ГА 11(70-11)",
      categorySlug: "kabelnaya-armatura",
    };
    expect(fitsProduct(cable, sleeve)).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "free", price: 0 })).toBe(false);
    expect(fitsProduct(cable, { ...base, slug: "clip", categorySlug: "krepezh" })).toBe(true);
  });

  it("reads the metal of a lug from its name", () => {
    const lug = (title: string) =>
      metalOf({ ...base, slug: "x", title, categorySlug: "kabelnaya-armatura" });
    expect(lug("Наконечник медный ТМ 50мм М50-10-12")).toBe("cu");
    expect(lug("Наконечники SC-50 Ф10")).toBe("cu");
    expect(lug("Наконечники кабельные медные луженые ТМЛ-SC 50-10")).toBe("cu");
    expect(lug("Гильзы  М-50")).toBe("cu");
    expect(lug("Наконечник Е-Cu 8/1,2/D=10/30")).toBe("cu");
    expect(lug("Наконечник А-50-10 Sirius")).toBe("al");
    expect(lug("Наконечник каб. ТА 16-8-5,4")).toBe("al");
    expect(lug("Гильза ГА 150")).toBe("al");
    expect(lug("Наконечник  м/а-185")).toBeNull();
    expect(lug("Наконечник DL-35")).toBeNull();
    expect(lug("Наконечник штыревой НШВИ 16-12")).toBeNull();
  });

  it("aluminium SIP wire: no copper lugs, SIP fittings of its section", () => {
    const sip = {
      ...base,
      slug: "sip-4-4x50",
      title: "Провод СИП-4 4×50-0,6/1",
      categorySlug: "kabel-provod",
      material: "Алюминий",
      crossSection: 50,
    };
    const lug = (title: string, crossSection: number | null = 50) => ({
      ...base,
      slug: title,
      title,
      crossSection,
      categorySlug: "kabelnaya-armatura",
    });
    const sipFitting = (title: string) => ({
      ...base,
      slug: title,
      title,
      categorySlug: "armatura-sip",
    });
    expect(fitsProduct(sip, lug("Наконечник медный ТМ 50мм М50-10-12"))).toBe(false);
    expect(fitsProduct(sip, lug("Наконечники SC-50 Ф10"))).toBe(false);
    expect(fitsProduct(sip, lug("Наконечник А-50-10 Sirius"))).toBe(true);
    expect(fitsProduct(sip, sipFitting("Зажим прокалывающий P 645 (16-150/6-35) для СИП"))).toBe(
      true
    );
    expect(fitsProduct(sip, sipFitting("Колпачок изолирующий CE 6-35 для СИП"))).toBe(false);
    expect(fitsProduct(sip, sipFitting("Гильза изолированная MJPT 50 для СИП"))).toBe(true);
    expect(fitsProduct(sip, sipFitting("Гильза изолированная MJPT 95 для СИП"))).toBe(false);
    expect(fitsProduct(sip, sipFitting("Зажим анкерный РА 1500"))).toBe(true);
  });

  it("copper cable: no aluminium lugs", () => {
    const vvg = {
      ...base,
      slug: "vvg",
      categorySlug: "kabel-provod",
      material: "Медь",
      crossSection: 16,
    };
    const lug = (title: string) => ({
      ...base,
      slug: title,
      title,
      crossSection: 16,
      categorySlug: "kabelnaya-armatura",
    });
    expect(fitsProduct(vvg, lug("Наконечник каб. ТА 16-8-5,4"))).toBe(false);
    expect(fitsProduct(vvg, lug("Наконечник медный ТМ 16мм М16-10-8"))).toBe(true);
  });

  it("reads the section range of a SIP fitting", () => {
    expect(sipSectionRange("Зажим прокалывающий P 616R (6-120/1,5-16) для СИП")).toEqual([6, 120]);
    expect(sipSectionRange("Зажим ответвительный прокалывающий Р4Х-150 (35-150; 35-150)")).toEqual([
      35, 150,
    ]);
    expect(sipSectionRange("Гильза изолированная MJPB 16-25 для ввода СИП")).toEqual([16, 25]);
    expect(sipSectionRange("Гильза изолированная MJPT 54,6 N для несущей жилы СИП")).toEqual([
      54.6, 54.6,
    ]);
    expect(sipSectionRange("Наконечник изолированный CPTAU 70 для СИП")).toEqual([70, 70]);
    expect(sipSectionRange("Зажим анкерный PA 1000 для СИП")).toBeNull();
    expect(sipSectionRange("Лента монтажная F 20.7 (20×0,7 мм, 50 м)")).toBeNull();
  });

  it("matches breakers to a contactor by rated current", () => {
    const contactor = { ...base, slug: "cjx2-0910", attrs: { ratedCurrent: "9" } };
    const picked = pickFitting(
      contactor,
      [
        { ...base, slug: "air-3200", attrs: { ratedCurrent: 3200 }, popularity: 99 },
        { ...base, slug: "va-800", attrs: { ratedCurrent: "800 А" }, popularity: 50 },
        { ...base, slug: "va-40", attrs: { ratedCurrent: "40" }, popularity: 30 },
        { ...base, slug: "va-10", attrs: { ratedCurrent: "10" } },
        { ...base, slug: "box" },
      ],
      4
    ).map((p) => p.slug);
    // 800 А and 3200 А are out; the nearest current first; unknown current after
    expect(picked).toEqual(["va-10", "box"]);
    expect(currentOf({ ...base, slug: "x", attrs: { ratedCurrent: "16,5 А" } })).toBe(16.5);
    expect(currentOf({ ...base, slug: "y" })).toBeNull();
    // from the name when the parameter is empty
    const named = (title: string) => currentOf({ ...base, slug: "n", title });
    expect(named("МАГНИТНЫЙ ПУСКАТЕЛЬ (КОНТАКТОР) CJX2-0910")).toBe(9);
    expect(named("Контактор LC1D25 220В")).toBe(25);
    expect(named("Контактор 80А")).toBe(80);
    expect(named("Автомат ВА47-29 3P 16 A")).toBe(16);
    expect(named("Рубильник РПС-250А")).toBe(250);
    expect(named("Корпус ЩРН-18 (265х440х120)")).toBeNull();
  });
});
