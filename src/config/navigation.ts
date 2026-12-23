import type { Locale } from "@/i18n/config";

export interface NavItem {
  label: string;
  href: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const mainNav: Record<Locale, NavItem[]> = {
  ru: [
    { label: "Каталог", href: "/catalog" },
    { label: "Электромонтаж", href: "/elektromontazh" },
    { label: "Блог", href: "/blog" },
    { label: "Компания", href: "/o-kompanii" },
    { label: "Доставка", href: "/dostavka" },
    { label: "Контакты", href: "/kontakty" },
  ],
  kk: [
    { label: "Каталог", href: "/catalog" },
    { label: "Электр монтажы", href: "/kk/elektromontazh" },
    { label: "Компания", href: "/kk/o-kompanii" },
    { label: "Жеткізу", href: "/kk/dostavka" },
    { label: "Төлем", href: "/kk/oplata" },
    { label: "Байланыс", href: "/kk/kontakty" },
  ],
  en: [
    { label: "Catalog", href: "/catalog" },
    { label: "Installation", href: "/en/elektromontazh" },
    { label: "About", href: "/en/o-kompanii" },
    { label: "Delivery", href: "/en/dostavka" },
    { label: "Payment", href: "/en/oplata" },
    { label: "Contacts", href: "/en/kontakty" },
  ],
};

const footerNavEn: NavGroup[] = [
  {
    title: "Products",
    items: [
      { label: "VVG / AVVG cable", href: "/en/kabeli-vvg-avvg" },
      { label: "SIP overhead cable", href: "/en/kabeli-sip" },
      { label: "Cable accessories", href: "/catalog?cat=kabelnaya-armatura" },
      { label: "Overhead line insulators", href: "/en/produkciya/izolyatory-vl" },
      { label: "Moulded-case circuit breakers", href: "/en/produkciya/avtomaty-va98" },
      { label: "TMG transformers", href: "/en/produkciya/transformatory-tmg" },
      { label: "All product groups", href: "/en/produkciya" },
    ],
  },
  {
    title: "For customers",
    items: [
      { label: "Delivery", href: "/en/dostavka" },
      { label: "Payment", href: "/en/oplata" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About us", href: "/en/o-kompanii" },
      { label: "Electrical installation", href: "/en/elektromontazh" },
      { label: "Contacts", href: "/en/kontakty" },
    ],
  },
];

const footerNavKk: NavGroup[] = [
  {
    title: "Өнімдер",
    items: [
      { label: "ВВГ / АВВГ кабелі", href: "/kk/kabeli-vvg-avvg" },
      { label: "СИП сымы", href: "/kk/kabeli-sip" },
      { label: "Кабель арматурасы", href: "/catalog?cat=kabelnaya-armatura" },
      { label: "Әуе желісінің оқшаулағыштары", href: "/kk/produkciya/izolyatory-vl" },
      { label: "Күштік автоматтар", href: "/kk/produkciya/avtomaty-va98" },
      { label: "ТМГ трансформаторлары", href: "/kk/produkciya/transformatory-tmg" },
      { label: "Барлық өнім топтары", href: "/kk/produkciya" },
    ],
  },
  {
    title: "Сатып алушыларға",
    items: [
      { label: "Жеткізу", href: "/kk/dostavka" },
      { label: "Төлем", href: "/kk/oplata" },
    ],
  },
  {
    title: "Компания",
    items: [
      { label: "Компания туралы", href: "/kk/o-kompanii" },
      { label: "Электр монтаж жұмыстары", href: "/kk/elektromontazh" },
      { label: "Байланыс", href: "/kk/kontakty" },
    ],
  },
];

const footerNavRu: NavGroup[] = [
  {
    title: "Продукция",
    items: [
      { label: "Популярные группы товаров", href: "/produkciya" },
      { label: "Кабель ВВГ / АВВГ", href: "/kabeli-vvg-avvg" },
      { label: "Промышленные кабели", href: "/promyshlennye-kabeli" },
      { label: "Провод СИП", href: "/kabeli-sip" },
      { label: "Кабельная арматура", href: "/catalog?cat=kabelnaya-armatura" },
      { label: "Изоляторы и арматура ВЛ", href: "/catalog?cat=izolyatory-armatura" },
      { label: "Опоры ВЛ, траверсы и оттяжки", href: "/catalog?cat=opory-vl" },
      { label: "Автоматические выключатели", href: "/catalog?cat=avtomaty" },
      { label: "Высоковольтное оборудование", href: "/catalog?cat=vysokovoltnoe" },
    ],
  },
  {
    title: "Покупателям",
    items: [
      { label: "Быстрый заказ", href: "/quick-order" },
      { label: "Доставка", href: "/dostavka" },
      { label: "Оплата и реквизиты", href: "/oplata" },
      { label: "Гарантия", href: "/garantiya" },
      { label: "Возврат товара", href: "/vozvrat" },
      { label: "Вопросы и ответы", href: "/faq" },
      { label: "Блог", href: "/blog" },
    ],
  },
  {
    title: "Компания",
    items: [
      { label: "О компании", href: "/o-kompanii" },
      { label: "Электромонтажные работы", href: "/elektromontazh" },
      { label: "Контакты", href: "/kontakty" },
    ],
  },
];

export const footerNav: Record<Locale, NavGroup[]> = {
  ru: footerNavRu,
  kk: footerNavKk,
  en: footerNavEn,
};

/** Правовые ссылки — выводятся мелкой строкой в нижней полосе футера. */
export const legalNav: NavItem[] = [
  { label: "Политика конфиденциальности", href: "/privacy" },
  { label: "Пользовательское соглашение", href: "/terms" },
];
