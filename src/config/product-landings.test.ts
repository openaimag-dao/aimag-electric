import { describe, expect, it } from "vitest";

import { articles } from "@/config/articles";
import {
  foldName,
  industrialCableMatch,
  landingForProduct,
  matchesLanding,
  productLandings,
  vvgCableMatch,
} from "@/config/product-landings";
import { industrialCablePages } from "@/config/industrial-cable-pages";

const slugOf = (title: string, category: string) => landingForProduct(title, category)?.slug;

describe("product landings", () => {
  it("matches real catalog names, including Latin look-alike letters", () => {
    expect(slugOf("PB3-10/630-III", "kommutatsiya")).toBe("razediniteli-vysokovoltnye");
    expect(slugOf("BP32-37B 31250-400A", "kommutatsiya")).toBe("rubilniki-vr32");
    expect(slugOf("CJX2-0910 9А", "kommutatsiya")).toBe("kontaktory-cjx2");
    expect(slugOf("Трансформатор напряжение HOЛIIM-10 10000/100", "transformatory")).toBe(
      "transformatory-napryazheniya"
    );
    expect(slugOf("РС83-А2.0 — Микропроцессорное устройство защиты", "zashchita")).toBe(
      "rs83-relejnaya-zaschita"
    );
    expect(slugOf("Трансформатор тока Т-0,66 75/5А", "transformatory")).toBe(
      "transformatory-toka-t-066"
    );
  });

  it("tells overhead-line hardware families apart", () => {
    const line = (title: string) => slugOf(title, "izolyatory-armatura");
    expect(line("Изолятор ПСД - 70Е")).toBe("izolyatory-podvesnye");
    expect(line("Изолятор ЛК 70/35-3 ГС")).toBe("izolyatory-podvesnye");
    expect(line("Изолятор штыревой фарфоровый н/в ТФ-20")).toBe("izolyatory-shtyrevye");
    expect(line("Изолятор 10кВ-65*120")).toBe("izolyatory-opornye");
    expect(line("Изолятор SM-76")).toBe("izolyatory-opornye");
    expect(line("Изолятор ИПУ-10/630-7,5 УХЛ1")).toBe("prohodnye-opornye-izolyatory");
    expect(line("Изоляторы ОПН 10кВ")).toBe("razryadniki-opn");
    expect(line("Зажим ПС-1-1")).toBe("zazhimy-soedinitelnye-plashechnye");
    expect(line("Зажим НБ-3-6Б")).toBe("zazhimy-natyazhnye-podderzhivayushchie");
    expect(line("Узел КГ-12-1")).toBe("scepnaya-armatura-vl");
    expect(slugOf("Вакуумный выключатель ВВ/АЕ 12-1250А/25кА", "kommutatsiya")).toBe(
      "vakuumnye-vyklyuchateli"
    );
    expect(line("Коробка с зажимами наборными КЗНС-16")).toBeUndefined();
    expect(slugOf("Искравой разрядник", "zashchita")).toBeUndefined();
  });

  it("covers overhead-line supports, substations and 10 kV current transformers", () => {
    const support = (title: string) => slugOf(title, "opory-vl");
    expect(support("Траверса ТМ-1 оцинкованная")).toBe("traversy-tm");
    expect(support("Опоры ж-б СВ 105 - 5")).toBe("stojki-sv");
    expect(support("Стойка железобетонная вибрированная СВ110-3,5 для опор ВЛ")).toBe("stojki-sv");
    expect(support("Проводник заземляющий ЗП-1 оцинкованный, L=2,0 м")).toBe(
      "metallokonstrukcii-opor-vl"
    );
    const transformer = (title: string) => slugOf(title, "transformatory");
    expect(transformer("Блочно-модульное здание 2КТПБ-630кВА")).toBe(
      "transformatornye-podstancii-ktp"
    );
    expect(transformer("Трансформатор ТПОЛ-10 150/5")).toBe("transformatory-toka-tpol-tzlm");
    expect(transformer("Трансформатор тока ТОЛ-10 100/5")).toBe("transformatory-toka-tol");
    // Broad pages list everything but never take a product from its exact family.
    expect(transformer("Трансформатор ТМГ 630/6(10)-0,4 У1, Д/Ун-11, У/Ун-0")).toBe(
      "transformatory-tmg"
    );
    const broad = (slug: string, title: string) =>
      matchesLanding(
        productLandings.find((l) => l.slug === slug)!,
        title
      );
    expect(broad("silovye-transformatory", "Трансформатор сухой ТСЛ-100/6(10)-0,4 У3")).toBe(true);
    expect(broad("silovye-transformatory", "Трансформатор силовой сухой ТС(З) 0,66 кВ")).toBe(true);
    expect(broad("silovye-transformatory", "Трансформатор напряжения НТМИ-10")).toBe(false);
    expect(broad("transformatory-toka", "Трансф.тока MSO-100 1500/5")).toBe(true);
    expect(broad("transformatory-toka", "Трансформатор ТПЛ 400/5")).toBe(true);
    expect(broad("transformatory-toka", "Трансформатор ТМГ 400/6(10)-0,4 У1")).toBe(false);
  });

  it("tells cable and bare wire marks apart", () => {
    const cable = (title: string) => slugOf(title, "kabel-provod");
    expect(cable("Кабель ВВГнг(А) 5*6ок(N,PE)-0,66")).toBe("kabel-vvgng");
    expect(cable("Кабель ВВГ нг 3*2,5")).toBe("kabel-vvgng");
    expect(cable("Кабель  ВВГнг(A)-LS 5х10ok (N, PE) 0,66кВ")).toBeUndefined();
    expect(cable("Кабель АВВГнг 4×16")).toBeUndefined();
    expect(cable("Провод  АС 240/39")).toBe("provod-as");
    expect(cable("АС 50/8,0 ГОСТ ЕКТ")).toBe("provod-as");
    expect(cable("Кабель АСБл-10-3х120")).toBeUndefined();
  });

  it("tells panel equipment and fasteners apart", () => {
    const breaker = (title: string) => slugOf(title, "avtomaty");
    expect(breaker("Автоматический выключатель ВА47-63 1Р-16А")).toBe("avtomaty-va47");
    expect(breaker("Автоматический выключатель постоянного тока ВА47-63DC 2Р-10А")).toBe(
      "avtomaty-va47"
    );
    expect(breaker("Вспомогательный контакт для автоматов ВА47-63")).toBeUndefined();
    expect(breaker("УЗО ВД63 2Р 16А 30мА")).toBe("uzo-difavtomaty");
    expect(breaker("Воздушный выключатель ВА1-1000А")).toBe("vozdushnye-avtomaty");
    expect(breaker("Автоматический выключатель АW-45  стационарные  Iп-1250A")).toBe(
      "vozdushnye-avtomaty"
    );
    expect(breaker("Выключатель автоматический ВА-98-225H 340010 250А")).toBe("avtomaty-va98");
    const switchgear = (title: string) => slugOf(title, "kommutatsiya");
    expect(switchgear("АВР 100A NZ7 125S CHINT")).toBe("avr");
    expect(switchgear("Выключатель нагрузки ВНА левый 630 с ПТ")).toBe(
      "vyklyuchateli-nagruzki-vna"
    );
    expect(switchgear("Выкл. нагрузки(рубильник)ВН32 2П 25А TDM")).toBe(
      "vyklyuchateli-nagruzki-vn32"
    );
    expect(switchgear("Кулачковый переключатель LW26-20 0101")).toBe("kulachkovye-pereklyuchateli");
    expect(slugOf("AM 75-A 10/5", "kip")).toBe("ampermetry-voltmetry");
    expect(slugOf("Датчик движения 1200Вт,", "kip")).toBeUndefined();
    expect(slugOf("Шайба/DIN125 M10", "krepezh")).toBe("bolty-gayki-shayby-din");
    expect(slugOf("Стопор на DIN-рейку EW-35", "krepezh")).toBeUndefined();
    expect(slugOf("Хомут  нейлоновый, Deluxe.СП 4,8*400 мм(Б), белый.", "kabelnaya-armatura")).toBe(
      "khomuty-neylonovye"
    );
  });

  it("does not take neighbours of the family", () => {
    expect(slugOf("Механическая блокировка для CJX2", "kommutatsiya")).toBeUndefined();
    expect(slugOf("Датчик уровня поплавковый ДПЭ-1", "zashchita")).toBeUndefined();
    expect(slugOf("Муфта асбестовая д. 100", "kabelnaya-armatura")).toBeUndefined();
    expect(slugOf("CJX2-0910 9А", "instrument")).toBeUndefined();
  });

  it("keeps titles and descriptions within search snippet limits and slugs unique", () => {
    expect(new Set(productLandings.map((l) => l.slug)).size).toBe(productLandings.length);
    for (const landing of productLandings) {
      expect(landing.title.length, landing.slug).toBeLessThanOrEqual(65);
      expect(landing.description.length, landing.slug).toBeLessThanOrEqual(160);
    }
  });

  it("links only to existing pages", () => {
    const slugs = new Set(productLandings.map((l) => `/produkciya/${l.slug}`));
    const posts = new Set(articles.map((a) => `/blog/${a.slug}`));
    for (const { href } of productLandings.flatMap((l) => l.related)) {
      if (href.startsWith("/produkciya/")) expect(slugs).toContain(href);
      if (href.startsWith("/blog/")) expect(posts).toContain(href);
    }
  });

  it("lists every ВВГ and АВВГ version without the neighbours", () => {
    const vvg = (title: string) => vvgCableMatch.test(foldName(title));
    expect(vvg("Кабель  ВВГнг(A)-LS 5х10ok (N, PE) 0,66кВ")).toBe(true);
    expect(vvg("ВВГ 2х1,5 0,66 кВ (300) ГОСТ EKT")).toBe(true);
    expect(vvg("Кабель АВВГ 3*16+1*10 ГОСТ EKT")).toBe(true);
    expect(vvg("Кабель АПвБбШв 4х120 1кВ")).toBe(false);
    expect(vvg("Кабель КВВГЭнг(А)-LS 14х1,5")).toBe(false);
  });

  it("covers every industrial cable page and tells the marks apart", () => {
    expect(Object.keys(industrialCableMatch).sort()).toEqual(
      industrialCablePages.map((page) => page.slug).sort()
    );
    const matches = (slug: string, title: string) =>
      industrialCableMatch[slug].test(foldName(title));
    expect(matches("vvgng-ls", "Кабель ВВГнг(A)-LS 5×10ok")).toBe(true);
    expect(matches("vvgng-ls", "Кабель ВВГнг(В)-FRLS 1×35")).toBe(false);
    expect(matches("vvgng-ls", "Кабель АВВГнг-LS 4×16")).toBe(false);
    expect(matches("vbshv", "Кабель АВБШв 3×240")).toBe(false);
  });
});
