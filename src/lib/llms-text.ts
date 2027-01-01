import { articles } from "@/config/articles";
import { DELIVERY_CITIES } from "@/config/delivery-cities";
import type { FocusGroup } from "@/config/focus-groups";
import { siteConfig } from "@/config/site";

interface Entry {
  href: string;
  name: string;
  /** Items in the catalog right now. */
  count?: number;
  note?: string;
}

const line = ({ href, name, count, note }: Entry) => {
  const details = [count ? `${count} поз. в каталоге` : "", note ?? ""].filter(Boolean).join(". ");
  return `- [${name}](${siteConfig.url}${href})${details ? `: ${details}` : ""}`;
};

/** Text of /llms.txt — a short, factual map of the site for AI assistants. */
export function buildLlmsText(data: {
  focus: FocusGroup[];
  landings: { slug: string; name: string; count: number; note?: string }[];
  categories: { slug: string; title: string; count?: number }[];
}): string {
  const { contacts } = siteConfig;
  const landingByHref = new Map(data.landings.map((l) => [`/produkciya/${l.slug}`, l]));
  const inFocus = new Set(data.focus.flatMap((g) => [g.href, ...g.links.map((l) => l.href)]));
  const entry = ({ href, label }: { href: string; label: string }) => {
    const landing = landingByHref.get(href);
    return line({ href, name: label, count: landing?.count, note: landing?.note });
  };

  return `# ${siteConfig.name}

> Поставщик кабеля, изоляторов, траверс, трансформаторов и другой электротехники для бизнеса в Казахстане. Склад и офис в Шымкенте, доставка транспортными компаниями по всему Казахстану.

- Адрес: г. ${contacts.address.addressLocality}, ${contacts.address.streetAddress}, Казахстан
- Телефон: ${contacts.phone}, WhatsApp: https://wa.me/${contacts.whatsapp}, email: ${contacts.email}
- Часы работы: ${contacts.workingHours}
- Покупатели: юридические лица и ИП. Счёт, коммерческое предложение, договор поставки.
- Доставка: самовывоз в Шымкенте; транспортными компаниями в города ${DELIVERY_CITIES.map((c) => c.name).join(", ")} и другие. Срок обычно 2–7 рабочих дней, зависит от перевозчика.
- Цены на сайте справочные. Точную цену, наличие и срок подтверждает менеджер.

${data.focus
  .map(
    (group) =>
      `## ${group.name}\n\n${[{ href: group.href, label: `${group.name}: весь раздел` }, ...group.links].map(entry).join("\n")}`
  )
  .join("\n\n")}

## Другие группы товаров

${data.landings
  .filter((l) => !inFocus.has(`/produkciya/${l.slug}`))
  .map((l) => line({ href: `/produkciya/${l.slug}`, name: l.name, count: l.count, note: l.note }))
  .join("\n")}

## Разделы каталога

${data.categories
  .filter((c) => !inFocus.has(`/catalog?cat=${c.slug}`))
  .map((c) => line({ href: `/catalog?cat=${c.slug}`, name: c.title, count: c.count }))
  .join("\n")}

## Условия и помощь

${[
  { href: "/dostavka", name: "Доставка по Казахстану" },
  { href: "/oplata", name: "Оплата" },
  { href: "/garantiya", name: "Гарантия" },
  { href: "/vozvrat", name: "Возврат" },
  { href: "/faq", name: "Вопросы и ответы" },
  { href: "/kontakty", name: "Контакты" },
  { href: "/o-kompanii", name: "О компании" },
  { href: "/kalkulyator-secheniya-kabelya", name: "Калькулятор сечения кабеля" },
  { href: "/quick-order", name: "Быстрый заказ по артикулам" },
  { href: "/elektromontazh", name: "Электромонтаж под ключ" },
]
  .map(line)
  .join("\n")}

## Статьи о выборе и закупке

${articles.map((a) => line({ href: `/blog/${a.slug}`, name: a.title })).join("\n")}
`;
}
