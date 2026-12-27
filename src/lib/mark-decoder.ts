import { foldName } from "@/config/product-landings";
import { pinInsulatorRows, svPoleRows } from "@/config/line-tables";
import { asWireRows, sipCurrentRows } from "@/config/wire-tables";

/**
 * Explains a product's designation part by part («ТМГ 630/6(10)-0,4»: 630 is the
 * power in kVA). Works from the catalog name alone and returns nothing when the
 * name does not follow a known pattern — a wrong explanation is worse than none.
 */
export type MarkRow = [part: string, meaning: string];

const ru = (value: number, digits = 0) =>
  value.toLocaleString("ru-RU", { maximumFractionDigits: digits });
const comma = (value: string) => value.replace(".", ",");

function powerTransformer(name: string): MarkRow[] {
  const match = /(ТМГ|ТСЛ)[ -]?(\d+)\/(6\(10\)|10|6)[-/]0,4/u.exec(name);
  if (!match) return [];
  const [, type, power, input] = match;
  const kva = Number(power);
  const current = (kv: number) => {
    const amps = kva / (Math.sqrt(3) * kv);
    return ru(amps, amps < 100 ? 1 : 0);
  };
  const inputs = input === "6(10)" ? [6, 10] : [Number(input)];
  const rows: MarkRow[] = [
    type === "ТМГ"
      ? ["ТМГ", "трёхфазный масляный трансформатор в герметичном баке"]
      : ["ТСЛ", "трёхфазный сухой трансформатор с литой изоляцией"],
    [power, `номинальная мощность ${ru(kva)} кВА`],
    [
      `${input}/0,4`,
      `понижает ${input === "6(10)" ? "6 или 10" : input} кВ до 0,4 кВ (400 В между фазами)`,
    ],
  ];
  if (/У1/u.test(name)) rows.push(["У1", "умеренный климат, установка на открытом воздухе"]);
  if (/У3/u.test(name)) rows.push(["У3", "умеренный климат, установка в закрытом помещении"]);
  const groups = [
    /Д\/УН-11/u.test(name) && "Д/Ун-11",
    /У\/УН-0/u.test(name) && "У/Ун-0",
    /У\/ZН-11/u.test(name) && "У/Zн-11",
  ].filter((group): group is string => Boolean(group));
  if (groups.length)
    rows.push([
      groups.join(", "),
      groups.length > 1
        ? "схемы и группы соединения обмоток, нужную указывают в заказе"
        : "схема и группа соединения обмоток",
    ]);
  if (/КИП/u.test(name)) rows.push(["с КИП", "с контрольно-измерительными приборами"]);
  rows.push(
    ["Ток на стороне 0,4 кВ", `около ${current(0.4)} А при полной нагрузке (расчёт)`],
    [
      `Ток на стороне ${inputs.join(" и ")} кВ`,
      `около ${inputs.map(current).join(" и ")} А при полной нагрузке (расчёт)`,
    ]
  );
  return rows;
}

function currentTransformer(name: string): MarkRow[] {
  const type =
    /(ТОЛ|ТПОЛ|ТПЛ|ТЛО|ТШП|ТШЛ)(?:[ -](0,66|10|20)(?![\d/]))?/u.exec(name) ??
    /(?:^| )(ТТА?|Т)[ -]?(0,66)/u.exec(name);
  if (!type && !/ТОКА/u.test(name)) return [];
  const primary = Number([...name.matchAll(/(?<![\d,.])(\d+)\/5(?!\d)/gu)].at(-1)?.[1]);
  if (!primary) return [];
  const rows: MarkRow[] = [];
  if (type) rows.push([type[1], "тип трансформатора тока"]);
  if (type?.[2]) rows.push([type[2], `класс напряжения ${type[2]} кВ`]);
  rows.push([
    `${primary}/5`,
    `первичный ток ${ru(primary)} А, вторичный 5 А; коэффициент трансформации ${ru(primary / 5)}`,
  ]);
  if (/0,5S/u.test(name)) rows.push(["0,5S", "класс точности обмотки для учёта"]);
  else if (/(^|[ -])0,5([ /-]|$)/u.test(name))
    rows.push(["0,5", "класс точности обмотки для учёта и измерений"]);
  if (/10Р/u.test(name)) rows.push(["10Р", "класс точности обмотки для релейной защиты"]);
  return rows;
}

function insulator(name: string): MarkRow[] {
  if (!/ИЗОЛЯТОР/u.test(name)) return [];
  let match = /(^| )(ПСД?) ?- ?(\d+)([А-Я])?/u.exec(name);
  if (match)
    return [
      [
        match[2],
        match[2] === "ПСД"
          ? "подвесной стеклянный двукрылый, для районов с загрязнённым воздухом"
          : "подвесной стеклянный",
      ],
      [match[3], `механическая нагрузка ${match[3]} кН, а не напряжение`],
      ...(match[4] ? ([[match[4], "исполнение изолятора"]] as MarkRow[]) : []),
      ["Напряжение", "зависит от числа изоляторов в гирлянде, его задаёт проект"],
    ];
  match = /(^| )ЛК ?(\d+)\/(\d+)/u.exec(name);
  if (match)
    return [
      ["ЛК", "линейный полимерный изолятор"],
      [match[2], `механическая нагрузка ${match[2]} кН`],
      [match[3], `для линии ${match[3]} кВ`],
    ];
  match = /(^| )(ТФ|ШФ|ШС) ?-? ?(\d+)([А-Я]+\d?)?/u.exec(name);
  if (match) {
    const [, , type, size, version] = match;
    const data = pinInsulatorRows.find(([mark]) => mark === `${type}-${size}${version ?? ""}`);
    return [
      [type, type === "ШС" ? "штыревой стеклянный" : "штыревой фарфоровый"],
      [
        size,
        type === "ТФ"
          ? "типоразмер; изолятор рассчитан на линии до 1 кВ"
          : `номинальное напряжение ${size} кВ`,
      ],
      ...(version ? ([[version, "исполнение изолятора"]] as MarkRow[]) : []),
      ...(data
        ? ([
            ["Нагрузка", `минимальная разрушающая сила ${data[1]} кН`],
            ...(data[2] === "—" ? [] : [["Путь утечки", `около ${data[2]} мм`]]),
            ...(data[3] === "—" ? [] : [["Вес", `около ${data[3]} кг`]]),
          ] as MarkRow[])
        : []),
      ["Крепление", "на штырь или крюк опоры, провод закрепляют вязкой"],
    ];
  }
  match = /(^| )ИПУ-(\d+)\/(\d+)-(\d+(?:,\d+)?)/u.exec(name);
  if (match)
    return [
      ["ИПУ", "изолятор проходной усиленный"],
      [match[2], `номинальное напряжение ${match[2]} кВ`],
      [match[3], `номинальный ток ${ru(Number(match[3]))} А`],
      [match[4], `минимальная разрушающая сила ${match[4]} кН`],
    ];
  match = /(^| )ИОС-(\d+)-(\d{3,4})/u.exec(name);
  if (match)
    return [
      ["ИОС", "изолятор опорный стержневой"],
      [match[2], `номинальное напряжение ${match[2]} кВ`],
      [match[3], `разрушающая сила ${match[3]} кгс, около ${ru(Number(match[3]) / 100, 1)} кН`],
    ];
  match = /(^| )(ИОР?)[ -](\d+)-(\d+(?:,\d+)?)/u.exec(name);
  if (match)
    return [
      [match[2], match[2] === "ИОР" ? "изолятор опорный ребристый" : "изолятор опорный"],
      [match[3], `номинальное напряжение ${match[3]} кВ`],
      [match[4], `минимальная разрушающая сила ${match[4]} кН`],
    ];
  return [];
}

function linePole(name: string): MarkRow[] {
  const pole = /(^|[^А-Я])СВ ?(\d{2,3}) ?- ?(\d+(?:,\d)?)/u.exec(name);
  if (pole) {
    const mass = svPoleRows.find(([mark]) => mark === `СВ${pole[2]}-${pole[3]}`)?.[2];
    return [
      ["СВ", "стойка железобетонная вибрированная, основа опоры ЛЭП"],
      [pole[2], `длина ${ru(Number(pole[2]) / 10, 1)} м`],
      [pole[3], `расчётный изгибающий момент ${pole[3]} тс·м: чем больше, тем прочнее стойка`],
      ...(mass
        ? ([["Вес", `около ${mass} кг, у разных заводов немного отличается`]] as MarkRow[])
        : []),
    ];
  }
  const crossarm = /^ТРАВЕРСА (ТМ)-(\d+)/u.exec(name);
  if (crossarm)
    return [
      ["ТМ", "траверса металлическая для железобетонных опор ВЛ 6–10 кВ"],
      [
        crossarm[2],
        "номер конструкции в типовом проекте 3.407.1-143, а не размер; соседние номера не взаимозаменяемы",
      ],
    ];
  return [];
}

function overheadWire(name: string): MarkRow[] {
  const as = /^(?:ПРОВОД )?АС[ -]?(\d+)\/(\d+(?:,\d)?)/u.exec(name);
  if (as) {
    const steel = as[2].replace(/,0$/u, "");
    const data = asWireRows.find(([size]) => size === `${as[1]}/${steel}`);
    return [
      ["АС", "неизолированный алюминиевый провод со стальным сердечником"],
      [as[1], `сечение алюминия ${as[1]} мм²`],
      [steel, `сечение стального сердечника ${steel} мм²`],
      ...(data
        ? ([
            ["Вес", `${data[1]} кг на километр без смазки (ГОСТ 839-80)`],
            ["Допустимый ток", `${data[3]} А на открытом воздухе (ПУЭ)`],
          ] as MarkRow[])
        : []),
    ];
  }
  const sip = /^ПРОВОД СИП-?([234]) (\d+) ?[*Х×] ?(\d+)(?:-(20|35|0,6\/1))?/u.exec(name);
  if (!sip) return [];
  const [, type, cores, section, voltage] = sip;
  const meaning = {
    "2": "самонесущий изолированный провод с изолированной несущей нулевой жилой",
    "3": "провод с защитной изоляцией, одна жила, для линий 6–20 кВ",
    "4": "самонесущий изолированный провод без несущей нулевой жилы",
  }[type]!;
  const current = sipCurrentRows.find(([size]) => size === section)?.[type === "3" ? 2 : 1];
  return [
    [`СИП-${type}`, meaning],
    [`${cores}×${section}`, `${coreCount(Number(cores))} сечением ${section} мм²`],
    ...(voltage
      ? ([
          [voltage, voltage === "0,6/1" ? "для линий до 1 кВ" : `для линий до ${voltage} кВ`],
        ] as MarkRow[])
      : []),
    ...(current && current !== "—"
      ? ([["Допустимый ток", `около ${current} А при температуре воздуха 25 °C`]] as MarkRow[])
      : []),
  ];
}

function coreCount(count: number): string {
  const word =
    count % 10 === 1 && count % 100 !== 11
      ? "жила"
      : [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)
        ? "жилы"
        : "жил";
  return `${count} ${word}`;
}

const ARMOURED = "изоляция из ПВХ, броня из стальных лент, шланг из ПВХ";

const CABLE_MARKS: [RegExp, string, string][] = [
  [/^АВББШВ/u, "АВБбШв", `алюминиевые жилы, ${ARMOURED}`],
  [/^АВБШВ/u, "АВБШв", `алюминиевые жилы, ${ARMOURED}`],
  [/^ВББШВ/u, "ВБбШв", `медные жилы, ${ARMOURED}`],
  [/^ВБШВ/u, "ВБШв", `медные жилы, ${ARMOURED}`],
  [/^АВВГ/u, "АВВГ", "алюминиевые жилы, изоляция и оболочка из ПВХ, без брони"],
  [/^КВВГ ?Э/u, "КВВГЭ", "контрольный кабель с медными жилами и общим экраном, изоляция из ПВХ"],
  [/^КВВГ/u, "КВВГ", "контрольный кабель с медными жилами, изоляция и оболочка из ПВХ"],
  [/^ВВГЭ/u, "ВВГЭ", "медные жилы, изоляция и оболочка из ПВХ, общий экран"],
  [/^ВВГП/u, "ВВГ-П", "плоский кабель: медные жилы, изоляция и оболочка из ПВХ, без брони"],
  [/^ВВГ/u, "ВВГ", "медные жилы, изоляция и оболочка из ПВХ, без брони"],
  [
    /^АСБЛ?/u,
    "АСБл",
    "алюминиевые жилы, бумажная пропитанная изоляция, свинцовая оболочка, броня из стальных лент",
  ],
];

function cable(name: string): MarkRow[] {
  const mark = name.replace(/^КАБЕЛЬ (КОНТРОЛЬНЫЙ )?/u, "");
  const family = CABLE_MARKS.find(([pattern]) => pattern.test(mark));
  const size =
    /(?<!\d)(\d+) ?[*Х×] ?(\d+(?:[,.]\d+)?) ?(ОК|МК|МС)?(?![\d,.])(?:\+(\d+)[*Х×](\d+(?:[,.]\d+)?))?/u.exec(
      mark
    );
  if (!family || !size || /LSL|CWB/u.test(mark)) return [];
  const [, cores, section, shape, extraCores, extraSection] = size;
  const rows: MarkRow[] = [[family[1], family[2]]];
  const group = /НГ ?(?:\( ?([АВ]) ?\))?/u.exec(mark);
  if (group)
    rows.push([
      group[1] ? `нг(${group[1]})` : "нг",
      `не распространяет горение при групповой прокладке${group[1] ? `, категория ${group[1]}` : ""}`,
    ]);
  if (/FRLS/u.test(mark)) rows.push(["FRLS", "огнестойкий, с пониженным дымо- и газовыделением"]);
  else if (/LS/u.test(mark)) rows.push(["LS", "пониженное дымо- и газовыделение"]);
  if (/^АСБЛ?-10/u.test(mark)) rows.push(["10", "номинальное напряжение 10 кВ"]);
  rows.push([
    `${cores}×${comma(section)}`,
    `${coreCount(Number(cores))} сечением ${comma(section)} мм²`,
  ]);
  if (extraCores)
    rows.push([
      `${extraCores}×${comma(extraSection)}`,
      `ещё ${coreCount(Number(extraCores))} сечением ${comma(extraSection)} мм²`,
    ]);
  const shapes: Record<string, string> = {
    ОК: "жила однопроволочная круглая",
    МК: "жила многопроволочная круглая",
    МС: "жила многопроволочная секторная",
  };
  if (shape) rows.push([shape.toLowerCase(), shapes[shape]]);
  if (/\( ?N[,.] ?РЕ ?\)/u.test(mark)) rows.push(["(N, PE)", "есть нулевая и защитная жилы"]);
  if (/0[,.]66/u.test(mark)) rows.push(["0,66", "номинальное напряжение 0,66 кВ"]);
  else if (/(\)|МК|МС)-1$/u.test(mark)) rows.push(["1", "номинальное напряжение 1 кВ"]);
  return rows;
}

export function decodeMark(title: string): MarkRow[] {
  const name = foldName(title);
  for (const decode of [
    powerTransformer,
    currentTransformer,
    insulator,
    linePole,
    overheadWire,
    cable,
  ]) {
    const rows = decode(name);
    if (rows.length) return rows;
  }
  return [];
}

/**
 * Catalog name in the words buyers type into search: «630 кВА» instead of
 * «630/6(10)-0,4 У1, Д/Ун-11», «опора ЛЭП» instead of «стойка вибрированная».
 * Used for <title> only; the page itself shows the full catalog name.
 */
export function searchName(title: string): string {
  const transformer = /^(.*?(?:ТМГ|ТСЛ)[ -]?)(\d+)\/(6\(10\)|10|6)[-/]0,4(.*)$/iu.exec(title);
  if (transformer) {
    const [, head, power, input, tail] = transformer;
    const zigzag = /У\/Zн-11/iu.test(tail) ? ", У/Zн-11" : "";
    const instruments = /КИП/iu.test(tail) ? " с КИП" : "";
    return `${head}${power} кВА ${input}/0,4 кВ${zigzag}${instruments}`;
  }
  const pole = /^Стойка железобетонная вибрированная (СВ\S+) для опор ВЛ$/iu.exec(title);
  if (pole) return `Опора ЛЭП, стойка ${pole[1]} железобетонная`;
  return title;
}
