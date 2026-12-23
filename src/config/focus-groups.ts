/**
 * The four directions the shop sells first of all. The homepage and /llms.txt
 * link from here to their pages, so search engines reach every family in one
 * step. `/produkciya/…` links are shown only while that page exists
 * (landingService.live()).
 */
export interface FocusGroup {
  name: string;
  /** Category page of the whole group. */
  href: string;
  links: { href: string; label: string }[];
}

export const focusGroups: FocusGroup[] = [
  {
    name: "Кабель и провод",
    href: "/catalog?cat=kabel-provod",
    links: [
      { href: "/kabeli-vvg-avvg", label: "Кабель ВВГ и АВВГ" },
      { href: "/kabeli-sip", label: "Провод СИП" },
      { href: "/produkciya/provod-as", label: "Провод АС для ЛЭП" },
      { href: "/produkciya/kabel-vvgng", label: "Кабель ВВГнг(А)" },
      { href: "/promyshlennye-kabeli/vvgng-ls", label: "Кабель ВВГнг(А)-LS" },
      { href: "/promyshlennye-kabeli/vbshv", label: "Бронированный кабель ВБШв" },
      { href: "/promyshlennye-kabeli/asbl-10", label: "Кабель АСБл-10" },
      { href: "/promyshlennye-kabeli/kvvg", label: "Контрольный кабель КВВГ" },
      { href: "/promyshlennye-kabeli/kg", label: "Гибкий кабель КГ" },
      { href: "/produkciya/provod-pv-pugv", label: "Провод ПВ1, ПВ3, ПуГВ" },
    ],
  },
  {
    name: "Изоляторы и арматура ВЛ",
    href: "/catalog?cat=izolyatory-armatura",
    links: [
      { href: "/produkciya/izolyatory-vl", label: "Изоляторы для ЛЭП" },
      { href: "/produkciya/izolyatory-podvesnye", label: "Подвесные изоляторы ПС, ПСД" },
      { href: "/produkciya/izolyatory-shtyrevye", label: "Штыревые изоляторы ТФ, ШФ, ШС" },
      { href: "/produkciya/izolyatory-opornye", label: "Опорные изоляторы ИО, ИОР, SM" },
      { href: "/produkciya/prohodnye-opornye-izolyatory", label: "Проходные изоляторы ИПУ, TG" },
      { href: "/produkciya/zazhimy-natyazhnye-podderzhivayushchie", label: "Зажимы НБ, НС, ПГН" },
      { href: "/produkciya/zazhimy-soedinitelnye-plashechnye", label: "Зажимы ПА, ПС, СОАС, А2А" },
      { href: "/produkciya/scepnaya-armatura-vl", label: "Сцепная арматура" },
      { href: "/produkciya/razryadniki-opn", label: "Разрядники РВО и ОПН" },
    ],
  },
  {
    name: "Опоры ЛЭП и траверсы",
    href: "/catalog?cat=opory-vl",
    links: [
      { href: "/produkciya/traversy-tm", label: "Траверсы ТМ" },
      { href: "/produkciya/stojki-sv", label: "Железобетонные опоры ЛЭП, стойки СВ" },
      { href: "/produkciya/metallokonstrukcii-opor-vl", label: "Оттяжки, хомуты, накладки" },
    ],
  },
  {
    name: "Трансформаторы",
    href: "/catalog?cat=transformatory",
    links: [
      { href: "/produkciya/silovye-transformatory", label: "Силовые трансформаторы: цены" },
      { href: "/produkciya/transformatory-tmg", label: "Масляные трансформаторы ТМГ" },
      { href: "/produkciya/suhie-transformatory-tsl", label: "Сухие трансформаторы ТСЛ" },
      { href: "/produkciya/transformatornye-podstancii-ktp", label: "Подстанции КТП" },
      { href: "/produkciya/transformatory-toka", label: "Трансформаторы тока" },
      { href: "/produkciya/transformatory-toka-tol", label: "Трансформаторы тока ТОЛ" },
      {
        href: "/produkciya/transformatory-toka-tpol-tzlm",
        label: "Трансформаторы тока ТПОЛ, ТЗЛМ",
      },
      { href: "/produkciya/transformatory-toka-t-066", label: "Трансформаторы тока Т-0,66" },
      { href: "/produkciya/transformatory-napryazheniya", label: "Трансформаторы напряжения" },
    ],
  },
];

/** Drops links to product-family pages that do not exist right now. */
export function liveFocusGroups(liveLandingSlugs: Iterable<string>): FocusGroup[] {
  const live = new Set([...liveLandingSlugs].map((slug) => `/produkciya/${slug}`));
  return focusGroups.map((group) => ({
    ...group,
    links: group.links.filter(({ href }) => !href.startsWith("/produkciya/") || live.has(href)),
  }));
}
