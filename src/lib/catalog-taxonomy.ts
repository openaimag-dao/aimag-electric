/**
 * Product "Тип" (a short reference-book value, ≤30 per category) and filter
 * parameters extracted from raw 1С titles such as "Авт.выкл.ВА47-29 2Р 63А"
 * or "Кабель ВВГнг(А)-LS 3×2,5". Pure — shared by scripts/enrich-catalog.ts
 * (fills AttributeValue rows), the admin "recalculate" action and tests.
 *
 * Principles:
 *  - the original title is never changed (search still uses it);
 *  - a value is extracted only when the title states it — nothing is guessed;
 *    a product no rule recognises gets type "Прочее" and is listed for review;
 *  - numeric codes (e.g. "10205") never become a type.
 */

import { mergedCategorySlugs } from "@/config/category-merges";

export const OTHER_TYPE = "Прочее";

/** Old category slugs (kabeli, provoda, izolyatory, mufty) use the rules of the category that absorbed them. */
const canonicalSlug = (slug: string) => mergedCategorySlugs[slug] ?? slug;

export interface TypeRule {
  type: string;
  re: RegExp;
}

/** Ordered: the first matching rule wins. Matched against the lower-cased title. */
export const TYPE_RULES: Record<string, TypeRule[]> = {
  avtomaty: [
    {
      type: "Дифавтомат",
      re: /(авт[а-я.]*\s*)?узо\s*ад|ад\s?1[24]|авдт|dz47le|wsb2le|блок узо|с узо|автомат узо|авт\.?\s*узо|авт[а-я.]*\s*выкл[а-я.]*\s*узо|rcbo|vigi|дифавтомат|pfl/,
    },
    { type: "УЗО", re: /узо|вд\s?1|вд-|rcd|дифференциальн/ },
    { type: "Автомат защиты двигателя", re: /двигат|ms-?\d|z-ms|gv2|gz1e|пкм/ },
    { type: "Воздушный автоматический выключатель", re: /воздушн|ва1[\s-]\d|[aа]w-?45|выкатн/ },
    { type: "Расцепитель и аксессуары", re: /расцепител|привод|^шинк|аксессуар|контакт доп|тяга/ },
    {
      type: "Устройство защиты и автоматики",
      re: /микропроцессор|устройство (релейной )?защиты|рс83/,
    },
    { type: "Выключатель нагрузки", re: /выключатель нагрузки/ },
    {
      type: "Автоматический выключатель силовой",
      re: /ва[\s-]?98|ва[\s-]?57|ва[\s-]?55|ва[\s-]?88|ва[\s-]?303|lzm|nzm|ва[\s-]?5[0-9]|а\s?37\d\d|[аa][мm]1-|dp[xх]\s?\d|adm3|в98|силов|литой/,
    },
    {
      type: "Автоматический выключатель модульный",
      re: /ва[\s-]?47|dz47|ва\s?101|bmo|авт[а-я.]*\s*выкл|автомат|выключатель автоматическ/,
    },
  ],
  "kabel-provod": [
    // Before the cables: «Кабель-канал 100х60» and «Кабельный ввод» are not cables.
    { type: "Кабельный канал и лоток", re: /кабельный канал|короб(?!к)|лоток|кабель-канал|^труба/ },
    { type: "Сальник / кабельный ввод", re: /^кабельный ввод|^сальник/ },
    { type: "Витая пара (UTP, FTP)", re: /utp|ftp|ксвпп|netlan/ },
    { type: "Кабель связи и слаботочный", re: /кабель связи|акустич|птпж/ },
    { type: "Провод самонесущий (СИП)", re: /сип/ },
    { type: "Кабель огнестойкий", re: /frls|frhf|fe180|огнестойк/ },
    { type: "Кабель контрольный", re: /квв|квб|кврг|контрольн/ },
    { type: "Кабель бронированный", re: /б[бш]ш|бшв|бббшв|асбл|сбл|ббшп|броне|бронир/ },
    { type: "Кабель гибкий", re: /(^|\s)кг[\s-]|кгн|кгтп|кгвг|кпгс|(кабель|провод).*гибк|рпш/ },
    { type: "Провод автомобильный (ПГВА)", re: /пгва/ },
    { type: "Канат и трос", re: /^канат|^трос/ },
    { type: "Провод соединительный (ПВС, ШВВП)", re: /пвс|шввп|пугвв/ },
    {
      type: "Провод установочный (ПВ, ПуГВ, АПВ)",
      re: /провод\s+(установочный\s+)?(а?пп?в|пугв|пугнп)|^а?пв[\s\d-]|пугв/,
    },
    {
      type: "Провод неизолированный (А, АС, М)",
      re: /провод\s+(ас|а|м)[\s-]?\d|неизолированн|^ас\s?\d/,
    },
    { type: "Кабель нагревательный", re: /нагреват|греющ|пнсв/ },
    { type: "Кабель силовой", re: /^кабель|ввг|аввг|пвбб|апвб|n2xy|nym|кабель медный/ },
    {
      type: "Кабельные конструкции",
      re: /полка кабельн|стойка кабельн|скоба|подвес|кабельное креплен/,
    },
    { type: "Вязка спиральная", re: /^вязк/ },
    { type: "Клемма и наконечник", re: /клемм|наконечн/ },
    { type: "Коробка распаячная", re: /коробк/ },
    { type: "Стяжка и крепёж кабеля", re: /стяжк|хомут/ },
    { type: "Проволока", re: /проволок/ },
    { type: "Муфта кабельная", re: /муфт/ },
  ],
  kommutatsiya: [
    {
      type: "Устройство АВР",
      re: /автоматического ввода|(^|[^а-я])авр([^а-я]|$)|^система автоматической комм/,
    },
    // Parts named after the contactor they fit are not contactors.
    { type: "Блокировки и аксессуары", re: /^катушка|^блокировк|^механи[а-я]* блокировк/ },
    { type: "Автомат защиты двигателя", re: /автомат пуска двигат/ },
    {
      type: "Контактор / магнитный пускатель",
      re: /пускател|контактор|cjx2|пмл|кми|пме|lc1/,
    },
    {
      type: "Выключатель-разъединитель / рубильник",
      re: /рубильник|рпс|ре[\s-]?19|вр\s?32|вр-?32|bp32|hd11|hr17|выключатель-разъединитель/,
    },
    {
      type: "Разъединитель высоковольтный",
      re: /разъ?е[дд]инител.*(в\/в|высоков|рвз|рлнд|рв\s|кв)|рвз|рлнд|pb3|gw4|рв-\d/,
    },
    { type: "Разъединитель", re: /разъ?ед[еи]нител/ },
    { type: "Выключатель заземления", re: /выключатель заземлен/ },
    { type: "Выключатель вакуумный", re: /вакуумн|вв\/ае/ },
    { type: "Выключатель нагрузки", re: /выключатель нагрузки|(^|[^а-я])вна/ },
    { type: "Переключатель кулачковый", re: /кулачков|lw26|lw112|переключатель/ },
    { type: "Кнопка и пост управления", re: /кнопк|кнопочн|пост упр|пку|xb2|хв2|xb-2|арвв/ },
    { type: "Реле", re: /реле/ },
    { type: "Выключатель концевой", re: /концев|ме81/ },
    { type: "Замок", re: /^ms\s?\d{3}/ },
    { type: "Привод", re: /привод/ },
    { type: "Держатель и основание предохранителя", re: /^основани.*ппн/ },
    { type: "Контакты и блоки контактов", re: /контакт|доп конт/ },
    { type: "Шина медная гибкая (MD5)", re: /^md5/ },
    {
      type: "Блокировки и аксессуары",
      re: /блокировк|вывод|присоедин|рукоятк|дугогасительн/,
    },
    { type: "Штанга оперативная", re: /штанг/ },
  ],
  "izolyatory-armatura": [
    // Goods that only mention an insulator, a clamp or DIN in the name.
    { type: "Выключатель нагрузки", re: /^выключатель нагрузки/ },
    { type: "Талреп и крепёж", re: /^талреп/ },
    { type: "Шина", re: /^шина/ },
    { type: "Коробка", re: /^коробка/ },
    { type: "Контактный бокс", re: /^контактный бокс/ },
    { type: "Реле", re: /^основание для реле/ },
    { type: "Колпачок / СИЗ", re: /^колпач/ },
    {
      type: "Изолятор подвесной",
      re: /изолятор[а-я]*\s.*(пс|псд|пф|пс-|подвесн)|^изолятор[а-я]* п[сф]/,
    },
    { type: "Изолятор штыревой", re: /шф|шс|штыр|шти|тф-/ },
    { type: "Изолятор опорный", re: /опорн|ио[\s-]|оф[п]?[\s-]|zj-|иос/ },
    { type: "Изолятор шинный", re: /sm-?\d|sm\d|шинн|din|ts-/ },
    { type: "Разрядник / ОПН", re: /разрядник|опн|ограничитель/ },
    { type: "Наконечник", re: /наконечн/ },
    { type: "Изолятор", re: /изолятор/ },
    { type: "Зажим", re: /зажим|сжим|плашечн|соас|а2а|а4а/ },
    { type: "Звено промежуточное", re: /звено/ },
    { type: "Серьга, ушко, скоба", re: /серьг|ушко|скоба|коромысл|узел креплен/ },
    { type: "Хомут", re: /хомут/ },
    { type: "Вязка спиральная", re: /вязк/ },
    { type: "Канат и трос", re: /канат|трос/ },
    { type: "Гаситель вибрации, ролик", re: /гасител|ролик/ },
    { type: "Узел крепления", re: /узел|крепление/ },
    { type: "Штанга оперативная", re: /штанг/ },
    { type: "Талреп и крепёж", re: /болт|гайк/ },
  ],
  transformatory: [
    { type: "Трансформаторная подстанция (КТП)", re: /ктп|подстанц/ },
    {
      type: "Трансформатор тока",
      re: /трансф[а-я.]*\s*тока|т-0[,.]66|тол-|тшп|тшл|тло|тпол|тпл|тзлм|тфзм|тта/,
    },
    { type: "Трансформатор специальный", re: /прогрев|ж\/д|тмто|омж/ },
    { type: "Трансформатор понижающий / разделительный", re: /осм|bk-|понижающ|разделит|ящик/ },
    { type: "Трансформатор напряжения", re: /трансформатор[а-я]* напряж|нами|знол|нол|ном/ },
    { type: "Трансформатор силовой масляный", re: /тм[гзфн]?[\s-]*\d|тдн|омп|масл/ },
    { type: "Трансформатор силовой сухой", re: /тсл|тсз|сух/ },
  ],
  "kabelnaya-armatura": [
    // Couplings that do not join cables: pipe, duct and rope ones.
    { type: OTHER_TYPE, re: /муфта (пп|асбест|натяжн)/ },
    { type: "Муфта концевая", re: /муфт[а-я]* конц|конц[а-я]* муфт|пкв|пкн|пк\w*тп|квтп/ },
    { type: "Муфта соединительная", re: /муфт[а-я]* соед|ст[пн]|сттп|муфта/ },
    { type: "Термоусадочная трубка", re: /термоусад|тут|ттш|drs|термоусаж/ },
    {
      type: "Наконечник",
      re: /наконечн|тмл|тм-|тм\s|(^|[^а-я])та[\s-]|sc-|нши|гильз|о[кн][а-я]*ватель е\s?\d/,
    },
    { type: "Сальник / кабельный ввод", re: /сальник|кабельный ввод|оконцеват|pg-/ },
    { type: "Гофротруба / металлорукав", re: /гофр|металлорукав|мет\.?\s?рукав|труба/ },
    { type: "Кабельный канал", re: /канал|короб/ },
    { type: "Маркировка", re: /маркиров|бирк|держатель klm|^кассета/ },
    { type: "Хомут и стяжка", re: /хомут|стяжк|полоска пряжка|липучка|скреп[ак]/ },
    { type: "Втулка", re: /втулк/ },
    { type: "Клемма", re: /клемм/ },
    { type: "Колпачок / СИЗ", re: /колпач|сиз/ },
    { type: "Лента и трубка изоляционная", re: /лента|трубка (тв|плетен)|изолент/ },
    { type: "DIN-рейка", re: /^дин-?рейка/ },
  ],
};

/**
 * Refinements for categories whose type is otherwise the first word of the
 * title: near-synonyms are grouped ("Бокорезы", "Длинногубцы", "Клещи") and
 * bare designations get a name ("ПТ-1,1-10-16А" is a fuse). Anything a rule
 * doesn't match still falls back to genericType().
 */
export const REFINE_RULES: Record<string, TypeRule[]> = {
  instrument: [
    { type: "Пистолеты для герметика, маслёнки", re: /пистолет.*герметик|^масленк/ },
    {
      type: "Плоскогубцы, бокорезы, клещи",
      re: /бокорез|плоскогубц|длинногубц|круглогубц|кусачк|щипц|клещи/,
    },
    { type: "Измерительный инструмент", re: /дальномер|детектор напр|штатив/ },
    { type: "Ножницы и сучкорезы", re: /ножниц|сучкорез/ },
    { type: "Пилы, лобзики, ножовки", re: /^(настольная )?пила|^ножовка|^лобзик/ },
    { type: "Станки и электроточила", re: /^станок|^электроточил/ },
    { type: "Дрели и шуруповёрты", re: /шуруповерт|^дрель/ },
    { type: "Шлифовальные и полировальные машины", re: /^машина|^бормашина/ },
    { type: "Диски, круги, щётки", re: /^диск|^круг|^щетка дисков/ },
    { type: "Коронка", re: /^адаптер bi-metal/ },
    { type: "Инструмент для зачистки проводов", re: /^инструмент для (зачистк|сняти)/ },
    { type: "Отвертка", re: /отвертк/ },
    { type: "Ключи, головки, трещотки", re: /^ключ|головка торц|рукоятка с храп/ },
    { type: "Долота, ломы, монтировки", re: /^долот|^лом |^монтировк/ },
    { type: "Ножи и лезвия", re: /^нож |^лезви|сменный нож/ },
    { type: "Фены, пылесосы, воздуходувки", re: /^фен|пылесос|воздуходувк/ },
    {
      type: "Краски, кисти, клей, пена",
      re: /^краск|^кист|^эмаль|^грунтовк|^растворител|^разбавител|^отвердител|^клей|^пена/,
    },
    { type: "Рулетка", re: /^лента (метрическ|измерительн)/ },
    { type: "Лента и изолента", re: /^лента|^изолент/ },
  ],
  zashchita: [
    { type: "Предохранитель", re: /^пт-?\s?1[.,]\d|^патрон|^набор.*предохранител/ },
    { type: "Ограничитель перенапряжения (ОПН)", re: /ограничитель перенапр|^опн/ },
    { type: "Плавкая вставка", re: /плавк[а-я]* вставк/ },
    { type: "Разрядник", re: /разрядник/ },
    { type: "Дуговая защита", re: /лайм|дуговы/ },
    { type: "Реле", re: /^реле|фотореле|для пром[а-я]*\.? реле/ },
    { type: "Микропроцессорное устройство защиты", re: /микропроцессор|^рс\s?8\d/ },
    { type: "Держатель и основание предохранителя", re: /^губка|^контакт|^держатель|^основание/ },
    { type: "Блок испытательный", re: /^блок испытательн/ },
  ],
  kip: [
    { type: "Амперметр", re: /^am\s?75|амперметр/ },
    { type: "Счётчик электроэнергии", re: /счетчик|меркурий/ },
    { type: "Датчик", re: /датчик/ },
    { type: "Модуль", re: /модуль/ },
    { type: "Микропроцессорное устройство", re: /микропроцессор/ },
    { type: "Индикатор и устройство индикации", re: /^индикатор|индикации/ },
    { type: "Таймер и регулятор", re: /^таймер|^регулятор/ },
    { type: "Весы лабораторные", re: /^весы/ },
    { type: "Клеммник измерительный", re: /^клеммник измер/ },
  ],
  "shchity-korpusa": [
    { type: "Замок", re: /замок|замка|тяги к замку/ },
    { type: "Щит", re: /^щиты?\s|щрв|пункт распределит/ },
    { type: "Лоток и короб", re: /лот[ок]|короб |короб$/ },
    { type: "Измерительный прибор", re: /амперметр|вольтметр/ },
    { type: "Вентиляция и обогрев", re: /^вентилятор|^решетка вент|^обогревател/ },
    {
      type: "DIN-рейка и крепления",
      re: /^дин-?рейка|^крепление стойк|^крепежный адаптер|^площадка самоклеящ/,
    },
    { type: "Сигнальная арматура и звонки", re: /сигнальная арматура|^звонок/ },
    { type: "Листовой изоляционный материал", re: /^полистирол|^(стекло)?текстолит/ },
    { type: "Знаки безопасности", re: /^знак/ },
    { type: "Ручка дверная", re: /^ручка двер/ },
  ],
  "opory-vl": [
    { type: "Опора и стойка", re: /^опор|^стойк/ },
    { type: "Кронштейн и оттяжка", re: /^кронштейн|^оттяжк/ },
  ],
  krepezh: [
    { type: "Болт", re: /^болт/ },
    { type: "Анкер", re: /анкер/ },
    { type: "Саморез и шуруп", re: /^саморез|^шуруп/ },
    { type: "Плетёный рукав", re: /плетен[а-я]* рукав|сетчатые трубки/ },
    { type: "Спиральная лента", re: /спиральн[а-я]* лент|лента спиральн/ },
    { type: "Хомут и стяжка", re: /хомут|стяжк/ },
  ],
  vysokovoltnoe: [
    { type: "Выключатель нагрузки (ВНА)", re: /^вна/ },
    { type: "Выключатель вакуумный", re: /вакуумн/ },
    { type: "Трансформатор тока", re: /трансформатор тока/ },
    { type: "Трансформатор напряжения", re: /трансформатор напряжен/ },
    { type: "КРУ и камеры КСО", re: /^кру|ксо-/ },
    { type: "Катодная защита", re: /катодн/ },
  ],
  "shiny-metall": [
    { type: "Полоса", re: /^перфополоса/ },
    { type: "Уголок металлический", re: /^уголок/ },
    { type: "Стойка и полка", re: /^стойка|^полка/ },
  ],
  "szi-gsm": [
    { type: "Спецодежда и обувь", re: /ботинк|костюм|одежд/ },
    { type: "Средства защиты", re: /респиратор|перчатк|диэлектрич/ },
    { type: "Аккумуляторная батарея", re: /^батаре|аккумулятор/ },
  ],
  "armatura-sip": [
    { type: "Гаситель вибрации", re: /гасител/ },
    { type: "Кронштейн", re: /^кронштейн/ },
    { type: "Зажим прокалывающий", re: /прокалыв/ },
    { type: "Зажим анкерный", re: /^зажим анкерн/ },
    { type: "Зажим поддерживающий и подвеска", re: /поддержив|подвес/ },
    { type: "Гильза изолированная", re: /^гильза/ },
    { type: "Наконечник изолированный", re: /^наконечник/ },
    { type: "Лента, скрепа, бугель", re: /^(лента|скреп|бугель)/ },
    { type: "Колпачок и хомут", re: /^(колпач|хомут|ремешок)/ },
  ],
  prochee: [
    { type: "Отопление и вентиляция", re: /завеса|конвектор|вентилятор|wing/ },
    { type: "Солнечная панель", re: /солнечн/ },
    { type: "Листовой изоляционный материал", re: /^(стекло)?текстолит/ },
    { type: "Перемычка для клемм", re: /^перемычка/ },
    { type: "Строительный стол", re: /строительный стол/ },
  ],
  elektroustanovochnye: [
    { type: "Концевая пластина и упор", re: /^концев|^(торцевая )?пластина|^стопор|^заглушка/ },
    { type: "Клемма и клеммник", re: /^клемм?ник|клемма|^зажимы клеммн/ },
    { type: "Перемычка", re: /^соединитель fbi/ },
    { type: "Розетки, вилки, выключатели", re: /^розетк|^вилк|^включател|^разъем/ },
    { type: "Звонок электрический", re: /^звонок/ },
  ],
  osveshchenie: [
    { type: "Арматура светосигнальная", re: /^арм[а-я.]*\s*(свето)?сигн/ },
    { type: "Светильники и LED-ленты", re: /светильник|лента led/ },
    { type: "Аккумуляторная батарея", re: /^батаре|аккумулятор/ },
  ],
};

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Fallback for categories without explicit rules: first meaningful word of the title, numeric/code prefixes stripped. */
export function genericType(title: string): string {
  const cleaned = title
    .replace(/^[\s\d\-./#№]+/, "")
    .replace(/["«»()]/g, " ")
    .trim();
  const word = cleaned.split(/[\s,.;:/-]+/).find((w) => /^[а-яё]{3,}$/i.test(w));
  if (!word) return OTHER_TYPE;
  return cap(word.toLowerCase());
}

export function classifyType(
  title: string,
  categorySlug: string
): { type: string; matched: boolean } {
  const rules = TYPE_RULES[categorySlug];
  const t = title.toLowerCase().replace(/ё/g, "е");
  if (rules) {
    for (const r of rules) {
      if (!r.re.test(t)) continue;
      // A generic "Автоматический выключатель 3Р 630А" is a moulded-case breaker, not a modular one.
      if (r.type === "Автоматический выключатель модульный") {
        const amps = [...t.matchAll(/(\d+)\s*[aа](?![a-zа-я])/g)].map((m) => Number(m[1]));
        if (amps.some((a) => a > 125))
          return { type: "Автоматический выключатель силовой", matched: true };
      }
      return { type: r.type, matched: true };
    }
    return { type: OTHER_TYPE, matched: false };
  }
  const refined = REFINE_RULES[categorySlug]?.find((r) => r.re.test(t));
  if (refined) return { type: refined.type, matched: true };
  const g = genericType(title);
  return { type: g, matched: g !== OTHER_TYPE };
}

/** Caps a category's generic types at `max` values: the most frequent keep their name, the rest become "Прочее". */
export function capTypes(types: string[], max = 30): Map<string, string> {
  // A name of several words comes from a rule (genericType() returns one word): it never
  // merges with a neighbour ("Трансформатор тока" / "…напряжения") and stays even for one product.
  const isNamed = (t: string) => t.includes(" ");
  // Word forms of one generic type ("Шина"/"Шины", "Предохранитель"/"Предохранители")
  // share a stem; the most frequent form names the group.
  const stem = (t: string) =>
    isNamed(t) ? t : t.toLowerCase().slice(0, Math.min(6, Math.max(3, t.length - 1)));
  const forms = new Map<string, Map<string, number>>();
  for (const t of types) {
    const s = t === OTHER_TYPE ? OTHER_TYPE : stem(t);
    const f = forms.get(s) ?? new Map<string, number>();
    f.set(t, (f.get(t) ?? 0) + 1);
    forms.set(s, f);
  }
  const groups = [...forms.entries()].map(([s, f]) => {
    const label = [...f.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const total = [...f.values()].reduce((a, b) => a + b, 0);
    return { s, label, total, members: [...f.keys()] };
  });
  const keep = new Set(
    groups
      .filter((g) => g.s !== OTHER_TYPE && (g.total >= 2 || isNamed(g.s)))
      .sort((a, b) => b.total - a.total)
      .slice(0, max - 1)
      .map((g) => g.s)
  );
  const out = new Map<string, string>();
  for (const g of groups)
    for (const m of g.members) out.set(m, keep.has(g.s) ? g.label : OTHER_TYPE);
  return out;
}

// --- parameter extraction --------------------------------------------------

export type ExtractedParams = Partial<{
  cableMark: string;
  execution: string;
  material: string;
  cores: number;
  crossSection: number;
  voltage: number;
  ratedCurrent: number;
  poles: number;
  curve: string;
  breakingCapacity: number;
  leakageCurrent: number;
  coilVoltage: number;
  power: number;
  thread: string;
  length: number;
  busSize: string;
  shrinkSize: string;
  currentRatio: string;
  modules: number;
  ipRating: string;
}>;

const num = (s: string) => Number(s.replace(",", "."));

/** Standard conductor sections, мм² — a lug/sleeve size is trusted only when it is one of these. */
const STANDARD_SECTIONS = new Set([
  0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630,
]);

/** "100/5" of a current transformer or an ammeter wired through one (secondary is always 1 or 5 А). */
function currentRatio(t: string): string | undefined {
  const m = t.match(/(?:^|[\s-])(\d{1,4})\s*\/\s*([15])\s*[AА]?(?![\d.,/РPВB(])/i);
  return m && Number(m[1]) >= 5 ? `${Number(m[1])}/${m[2]}` : undefined;
}

/** Cable/wire mark as written after "Кабель"/"Провод": "ВВГнг(А)-LS" → mark "ВВГ", execution "нг(А)-LS". */
export function parseCableMark(title: string): { mark: string; execution: string | null } | null {
  const m = title
    .replace(/КВВГ\s+Э/, "КВВГЭ")
    .replace(/NETLAN\s+/i, "")
    .replace(
      /^(кабель|провод)\s+((силовой|контрольный|медный|гибкий|бронированный|самонесущий)\s+)*/i,
      ""
    )
    .match(
      /^([A-ZА-ЯЁa-zа-яё*0-9]+(?:-\d)?(?:нг)?(?:\s?\(\s?[АA]\s?\))?(?:-?\s?(?:LS|FRLS|HF|FRHF|LSLTx|LSL))?)/
    );
  if (!m) return null;
  const raw = m[1].replace(/\s+/g, "");
  if ((raw.match(/[А-ЯЁA-Z]/g) ?? []).length < 2 || /^(\d|PVC)/.test(raw)) return null;
  const upper = raw.toUpperCase();
  let execution: string | null = null;
  if (/FRHF/.test(upper)) execution = "нг-FRHF";
  else if (/FRLS/.test(upper) || /FE180/.test(title.toUpperCase())) execution = "нг-FRLS";
  else if (/HF/.test(upper)) execution = "нг-HF";
  else if (/LS/.test(upper)) execution = "нг-LS";
  else if (/НГ/.test(upper) || /\sнг\b/i.test(title)) execution = "нг";
  const mark = raw
    .replace(/нг.*$/i, "")
    .replace(/\(.*$/, "")
    .replace(/-(LS|FRLS|HF|FRHF).*$/i, "")
    .replace(/^(ПВ\d)-\d+$/, "$1")
    .replace(/-?\d+$/, (d) => (/^СИП|^ПВ/i.test(raw) ? d : ""));
  if (mark.length < 2) return null;
  return { mark: mark.replace(/^сип/i, "СИП").replace(/(?<=[А-Я])-(?=\d)/, "-"), execution };
}

/**
 * Core material by the Russian cable-mark convention: a leading "А" means
 * aluminium (АВВГ, АПвБбШв, АСБл), СИП is aluminium, "АС" is steel-aluminium,
 * any other Cyrillic power/control/installation mark is copper (ВВГ, КГ,
 * ПВС, ПвБбШп…). Returns null for marks the convention doesn't cover.
 */
export function materialFromMark(mark: string): string | null {
  const m = mark.toUpperCase();
  if (/^АС(-|$)/.test(m)) return "Сталеалюминий";
  if (/^(ПНСВ|ПТПЖ)/.test(m)) return "Сталь";
  if (/^СИП|^А[А-Я]/.test(m)) return "Алюминий";
  if (/^(А|М)(-|$)/.test(m)) return m.startsWith("А") ? "Алюминий" : "Медь";
  if (/^[БВГКНППРШ][А-Я]/.test(m) || /^(NYM|N2XY|NYY)/.test(m)) return "Медь";
  return null;
}

export function extractParams(title: string, rawCategorySlug: string): ExtractedParams {
  const categorySlug = canonicalSlug(rawCategorySlug);
  const t = title.replace(/ё/g, "е");
  const p: ExtractedParams = {};

  const kv = t.match(/(\d+(?:[.,]\d+)?)\s*к[ВB](?![АAаaтТ]|\.?\s*мм)/i);
  if (kv) p.voltage = num(kv[1]);

  // «100х60» of a duct and «3,6х200» of a cable tie are sizes, not cores × section.
  if (categorySlug === "kabel-provod" && /канал|короб|лоток|ввод|стяжк|хомут|^труба/i.test(t))
    return p;
  if (categorySlug === "kabel-provod" && /^(кабель|провод)|^[А-ЯA-Z]{2,}[\s\d]/i.test(t)) {
    const mark = parseCableMark(t);
    if (mark) {
      p.cableMark = mark.mark;
      if (mark.execution) p.execution = mark.execution;
      const mat = materialFromMark(mark.mark);
      if (mat) p.material = mat;
    }
    const cs = t.match(/(\d{1,2})\s*[×xх*]\s*(\d+(?:[.,]\d+)?)/i);
    // «4x2xAWG24» and «1х2х1,2» are pairs × 2 × wire diameter in mm, not a section.
    const pairs = t.match(/(\d{1,2})\s*[×xх*]\s*2\s*[×xх*]\s*(?:\d|AWG)/i);
    if (pairs) p.cores = Number(pairs[1]) * 2;
    else if (cs) {
      p.cores = Number(cs[1]);
      // ПТПЖ is also sized by the wire diameter.
      if (!/^ПТПЖ/.test(p.cableMark ?? "")) p.crossSection = num(cs[2]);
      // «3х16+1х10» has four cores.
      const extra = t
        .slice(cs.index! + cs[0].length)
        .match(/^\s*[а-я]{0,2}\s*\+\s*(\d)\s*[×xх*]\s*\d/i);
      if (extra) p.cores += Number(extra[1]);
    }
    if (p.voltage === undefined) {
      const tail = t.match(/-\s?(0[,.]66|1|6|10|35)\s*(кв)?\s*$/i);
      // «ПВ1-6» is a section of 6 мм², not 6 кВ.
      if (tail && p.cableMark && !/^ПВ\d?$/.test(p.cableMark)) p.voltage = num(tail[1]);
    }
    return p;
  }

  if (categorySlug === "avtomaty" && /микропроцессор|устройство защиты|расцепител/i.test(t))
    return {};
  if (categorySlug === "avtomaty" || categorySlug === "kommutatsiya") {
    const curve = t.match(
      /(?:^|[\s(,-])([BCDСВ])\s?(?!98)(\d{1,3})(?![\d.,L]|\s*к?[AА](?!C(?!\/)))/
    );
    const amps = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*[AАaа](?=C\/DC|(?![A-Za-zА-Яа-я]))/g)].map(
      (m) => num(m[1])
    );
    const ampsFromIh = t.match(/I[hпn]\s*-?\s*(\d+)\s*[AА]/i);
    if (curve) {
      p.curve = curve[1].replace("С", "C").replace("В", "B");
      p.ratedCurrent = Number(curve[2]);
    }
    if (amps.length) p.ratedCurrent = amps[amps.length - 1];
    else if (ampsFromIh) p.ratedCurrent = Number(ampsFromIh[1]);
    const poles = t.match(/(?:^|[\s(,.])([1-4])\s?[PРрpпП](?![a-zа-я])/);
    if (poles) p.poles = Number(poles[1]);
    const ka = t.match(/(\d+(?:[.,]\d+)?)\s*к[AА](?![A-Za-zА-Яа-я])/i);
    if (ka) p.breakingCapacity = num(ka[1]);
    const ma = t.match(/(\d+)\s*м[AА]/i);
    if (ma) p.leakageCurrent = Number(ma[1]);
    if (categorySlug === "kommutatsiya") {
      const coil = t.match(
        /(?:AC|DC|~|=)?\s*(12|24|36|48|110|127|220|230|380|400)\s*[VВB](?![a-zа-я])/i
      );
      if (coil && /пускат|контактор|катушк|реле|cjx|пмл|кми/i.test(t) && !/ел-11/i.test(t))
        p.coilVoltage = Number(coil[1]);
    }
    // «D50» in «LC2 D50» and «С11» in «YOM С11-20А» are sizes: only breakers have a curve.
    if (categorySlug === "kommutatsiya") delete p.curve;
    // A coil or an interlock is named after the contactors it fits; a series has no one current.
    const part = /^(катушк|блокировк|механи[а-я]* блокировк)/i.test(t);
    if (part) delete p.poles;
    if (part || /от\s*\d+\s*[AА]?\s*(по|до)\s*\d/i.test(t)) delete p.ratedCurrent;
    delete p.voltage;
    return p;
  }

  if (categorySlug === "transformatory") {
    const kva =
      t.match(/(?:ТМ[ГЗФН]?|ТСЛ|ТСЗ|ТМЗ)[\s-]*(\d+)\s*\//i) ?? t.match(/(\d+)\s*кВ[АA](?!р)/i);
    // «25–2500 кВА» is a series: no one power.
    if (kva && !/\d\s*(?:[–—-]|до)\s*\d+\s*кВ[АA]/i.test(t)) p.power = Number(kva[1]);
    // The higher side, in every spelling: «100/6(10)-0,4», «250/10(6)», «100/10/0,4кВ», «1600/35-10.5кВ».
    const dual = t.match(/\/\s*(\d+)\s*\(\s*(\d+)\s*\)/);
    const sides = t.match(/ТМ[ГЗФН]?[\s-]*\d+\s*\/\s*(\d+)\s*[-/]\s*\d/i);
    const hv = sides ?? t.match(/(?:ТОЛ|ТПОЛ|ТФЗМ|НАМИ|ЗНОЛ|НОЛ)[\s-]*(\d+)/i);
    if (dual) p.voltage = Math.max(Number(dual[1]), Number(dual[2]));
    else if (hv) p.voltage = Number(hv[1]);
    else if (/Т-0[,.]66|ТТА-0[,.]66|ТШП\s*0[,.]66/i.test(t)) p.voltage = 0.66;
    if (/тока|^Т[ОПЛ]/i.test(t)) p.currentRatio = currentRatio(t);
    return p;
  }

  if (categorySlug === "izolyatory-armatura") {
    // The «ПС» of «Зажим ПС-1-1» is a clamp, not a glass insulator.
    if (!/^(проходной |опорный )?изолятор|разрядник|опн|ограничитель/i.test(t)) return p;
    if (p.voltage === undefined) {
      const cls = t.match(/(?:ШФ|ШС|ИОС|ИПУ|РВО|ПС|ОФП|ИО)[\s-]*(\d+)/i);
      if (cls && [6, 10, 20, 35, 110].includes(Number(cls[1]))) p.voltage = Number(cls[1]);
    }
    if (/фарфор|ШФ/i.test(t)) p.material = "Фарфор";
    else if (/стекл|ШС|ПС-?\d|ПСД/i.test(t)) p.material = "Стекло";
    else if (/полимер|ЛК|ОСК/i.test(t)) p.material = "Полимер";
    return p;
  }

  if (categorySlug === "kabelnaya-armatura") {
    // «10х70-120» is the range a joint fits, not one section.
    const cs = t.match(/(?<!\d)([1-5])\s*[×xх*]\s*(\d+(?:[.,]\d+)?)(?![\d.,]|\s*[-/хx×*]\s*\d)/i);
    if (cs && /муфт/i.test(t)) p.crossSection = num(cs[2]);
    const dash = t.match(/(?:ПКВ|КВТп|СТп|ПКНТп|ЗПКВТО|КВТ|СТП)\w*\s*[(-]?\s*(\d+)[-хx×]/i);
    if (dash && p.voltage === undefined && [1, 6, 10, 20, 35].includes(Number(dash[1])))
      p.voltage = Number(dash[1]);
    // "ТМЛ 10-6", "SC-16 Ф6", "ГА 150", "А-50-10", "ТМЛ-SC 10-8": the first number is the section.
    const lug = t.match(
      /^(?:наконечник|гильз)[а-я]*.*?(?:^|[\s,.-])(?:ТМЛ-SC|ТМЛ|ТМ|ТА|ТАМ|SCA\(JGK\)|SC|DTG?|DL|ГА|ГМЛ?|А|НШВИ)[\s-]*(\d+(?:[.,]\d+)?)/i
    );
    if (lug && STANDARD_SECTIONS.has(num(lug[1]))) p.crossSection = num(lug[1]);
    const shrink = t.match(/(\d{1,3})\s*\/\s*(\d{1,3}(?:[.,]\d)?)/);
    if (shrink && /термоус|ТУТ|ТТ[КШ]/i.test(t) && Number(shrink[1]) > num(shrink[2]))
      p.shrinkSize = `${shrink[1]}/${shrink[2].replace(",", ".")}`;
    return p;
  }

  if (categorySlug === "krepezh") {
    const thread = t.match(/(?:^|[\s/-])[МM][\s-]?(\d{1,2})(?!\d|[.,]\d)/);
    if (thread) p.thread = `М${Number(thread[1])}`;
    else {
      const rod = t.match(/^шпильк[а-я]*.*?\s(\d{1,2})\s*[*xх×]\s*(?:1000|2000)/i);
      if (rod) p.thread = `М${Number(rod[1])}`;
    }
    // Bolt length is the last "×N" of the size; the middle one ("8g", "8") is the strength grade.
    if (/^болт/i.test(t) && !/анкерн/i.test(t)) {
      const len = t.match(/[МM][\s-]?\d{1,2}(?:\s*[*xх×]\s*8g?)?\s*[*xх×]\s*(\d{2,3})(?!\d)/i);
      if (len) p.length = Number(len[1]);
    }
    return p;
  }

  if (categorySlug === "shiny-metall") {
    if (!/^(?:шин[аы]|профиль алюм)/i.test(t) || /нулев/i.test(t)) return p;
    const bus = t.match(/(?:^|[\s])(\d{1,2})\s*[*xх×]\s*(\d{2,3})(?!\d)/i);
    if (bus && Number(bus[1]) < Number(bus[2])) p.busSize = `${bus[1]}×${bus[2]}`;
    if (/медн|ШМТ|М1/i.test(t)) p.material = "Медь";
    else if (/алюм|АД[0З3]/i.test(t)) p.material = "Алюминий";
    return p;
  }

  if (categorySlug === "zashchita") {
    if (/предохранител|вставк|^ПТ|^ППН|^ПН|реле тепл/i.test(t)) {
      // A range ("50-70А") is a setting, not one rated current.
      const amps = [
        ...t.matchAll(/(?<![\d.,]|\d\s?-)(\d+(?:[.,]\d+)?)\s*[AА](?![A-Za-zА-Яа-я])/g),
      ].map((m) => num(m[1]));
      if (amps.length) p.ratedCurrent = amps[amps.length - 1];
    }
    return p;
  }

  if (categorySlug === "kip") {
    if (/амперметр|^АМ\s?75|^AM\s?75/i.test(t)) p.currentRatio = currentRatio(t);
    return p;
  }

  if (categorySlug === "shchity-korpusa") {
    const ip = t.match(/IP[\s-]?(\d{2})(?!\d)/i);
    if (ip) p.ipRating = `IP${ip[1]}`;
    const modules =
      t.match(/(?<!\d)(\d{1,2})\s*мод/i) ??
      t.match(/ЩР[НВ]о?(?:-П)?\s*-\s*(\d{1,2})(?!\d|\s*[*xх×])/i);
    if (modules && Number(modules[1]) > 1) p.modules = Number(modules[1]);
    return p;
  }

  return p;
}

/** Attribute definitions the enrichment creates (key → name/type/unit), so facets have labels. */
export const EXTRACTED_ATTRIBUTES: Record<
  string,
  { name: string; type: "STRING" | "NUMBER"; unit: string | null; order: number }
> = {
  catalogType: { name: "Тип", type: "STRING", unit: null, order: 0 },
  cableMark: { name: "Марка", type: "STRING", unit: null, order: 5 },
  execution: { name: "Исполнение", type: "STRING", unit: null, order: 6 },
  ratedCurrent: { name: "Номинальный ток", type: "NUMBER", unit: "А", order: 10 },
  poles: { name: "Количество полюсов", type: "NUMBER", unit: null, order: 11 },
  curve: { name: "Характеристика", type: "STRING", unit: null, order: 12 },
  breakingCapacity: { name: "Отключающая способность", type: "NUMBER", unit: "кА", order: 13 },
  leakageCurrent: { name: "Ток утечки", type: "NUMBER", unit: "мА", order: 14 },
  coilVoltage: { name: "Напряжение катушки", type: "NUMBER", unit: "В", order: 15 },
  power: { name: "Мощность", type: "NUMBER", unit: "кВА", order: 16 },
  thread: { name: "Резьба", type: "STRING", unit: null, order: 17 },
  length: { name: "Длина", type: "NUMBER", unit: "мм", order: 18 },
  busSize: { name: "Размер шины", type: "STRING", unit: "мм", order: 19 },
  shrinkSize: { name: "Диаметр до/после усадки", type: "STRING", unit: "мм", order: 20 },
  currentRatio: { name: "Номинальный ток, перв./втор.", type: "STRING", unit: "А", order: 21 },
  modules: { name: "Модулей", type: "NUMBER", unit: null, order: 22 },
  ipRating: { name: "Степень защиты", type: "STRING", unit: null, order: 23 },
};
