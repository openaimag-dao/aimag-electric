import type { Metadata } from "next";
import { translatedAlternates } from "@/i18n/config";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { siteConfig } from "@/config/site";
import { defaultOgImages } from "@/lib/og-image";
import { articles } from "@/config/articles";
import { buildFaqJsonLd } from "@/lib/faq-jsonld";
import { ampacityTable } from "@/lib/cable-calc";
import { landingService } from "@/server/services";
import { BuyingFacts } from "@/components/common/buying-facts";
import { ContentBlocks } from "@/components/common/content-blocks";
import { ProductPriceTable } from "@/components/common/product-price-table";
import { ProductCard } from "@/components/catalog/product-card";
import { Badge } from "@/components/ui/badge";
import { QuoteDialog } from "@/components/common/quote-dialog";
import type { ArticleBlock } from "@/config/articles";
import { pageTitle } from "@/lib/product-seo-title";

const TITLE = "Кабель ВВГ и АВВГ — цена за метр, купить в Шымкенте";
const DESCRIPTION =
  "Силовой кабель ВВГ, ВВГнг(А), ВВГнг-LS и АВВГ: цены за метр по сечениям, допустимый ток, разница между марками. Шымкент, доставка по Казахстану.";

export const metadata: Metadata = {
  title: pageTitle(TITLE),
  description: DESCRIPTION,
  alternates: translatedAlternates("/kabeli-vvg-avvg", "ru"),
  openGraph: {
    images: defaultOgImages,
    title: TITLE,
    description: DESCRIPTION,
    url: `${siteConfig.url}/kabeli-vvg-avvg`,
    type: "website",
  },
};

/** Cards shown with photos; the price table below lists every item. */
const CARD_LIMIT = 8;

const aluminumCurrent = new Map(
  ampacityTable("aluminum").map((row) => [row.crossSectionMm2, row.currentA])
);
const currentRows = ampacityTable("copper")
  .filter((row) => row.crossSectionMm2 <= 150)
  .map((row) => [
    String(row.crossSectionMm2).replace(".", ","),
    String(row.currentA),
    String(aluminumCurrent.get(row.crossSectionMm2) ?? "—"),
  ]);

const content: ArticleBlock[] = [
  {
    kind: "p",
    text: "ВВГ и АВВГ — самые массовые марки силового кабеля с ПВХ-изоляцией для стационарной прокладки: в зданиях, на промышленных объектах, при вводе в щиты и подключении оборудования. Разница между ними — в материале жилы, а между модификациями внутри каждой марки — в поведении при пожаре.",
  },
  { kind: "h2", text: "ВВГ или АВВГ: что выбрать" },
  {
    kind: "table",
    headers: ["Параметр", "ВВГ", "АВВГ"],
    rows: [
      ["Материал жилы", "медь", "алюминий"],
      ["Проводимость", "выше", "ниже — требует большего сечения на ту же нагрузку"],
      ["Цена за метр", "выше", "ниже"],
      [
        "Типичное применение",
        "внутренняя проводка, ответственные линии",
        "магистральные и вводные линии, где допустим алюминий по проекту",
      ],
    ],
  },
  { kind: "h2", text: "Допустимый ток ВВГ и АВВГ по сечению" },
  {
    kind: "table",
    headers: ["Сечение, мм²", "ВВГ, А", "АВВГ, А"],
    rows: currentRows,
  },
  {
    kind: "note",
    text: "Токи справочные, для открытой прокладки на воздухе. В трубе, в пучке и в жару допустимый ток меньше, а на длинной линии сечение увеличивают из-за потери напряжения. Окончательный выбор делает проектировщик.",
  },
  { kind: "h2", text: "Модификации по пожаробезопасности" },
  {
    kind: "list",
    items: [
      "ВВГ / АВВГ — базовые марки; применимость конкретного исполнения проверяют по документации изготовителя и проекту",
      "ВВГнг / АВВГнг — исполнение с нормируемым нераспространением горения при групповой прокладке; категорию уточняют по полной маркировке",
      "ВВГнг(А)-LS / АВВГнг(А)-LS — нераспространение горения при групповой прокладке по категории А и пониженное дымо- и газовыделение",
    ],
  },
  {
    kind: "note",
    text: "Полную маркировку и порядок согласования поставки разбираем в статье о закупке ВВГнг ниже.",
  },
];

const faq = [
  {
    q: "Сколько стоит кабель ВВГ за метр?",
    a: "Цены за метр с НДС указаны в таблице на этой странице. Они зависят от марки, числа жил и сечения. На большой метраж пришлём расчёт по заявке.",
  },
  {
    q: "Какие сечения ВВГ и АВВГ есть в наличии?",
    a: "Уточните нужную марку и сечение в каталоге. Наличие конкретной позиции подтвердим при запросе КП.",
  },
  {
    q: "Можно ли заказать кабель отрезком, а не полным барабаном?",
    a: "Укажите нужную длину и способ отгрузки в заявке — проверим возможность для конкретной позиции.",
  },
  {
    q: "В чём разница между ВВГнг и ВВГнг(А)-LS?",
    a: "Для исполнения «нг» нормируется нераспространение горения при групповой прокладке. ВВГнг(А)-LS указывает категорию А и пониженное дымо- и газовыделение. Требуемые свойства определяет проект; эти обозначения не означают негорючесть или огнестойкость.",
  },
];

export default async function VvgAvvgPage() {
  const products = await landingService.vvgProducts();
  const byName = [...products].sort((a, b) =>
    a.title.localeCompare(b.title, "ru", { numeric: true })
  );
  const faqLd = buildFaqJsonLd(faq);
  const article = articles.find((a) => a.slug === "vvg-vs-vvgng-ls");

  return (
    <div className="bg-secondary/20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <div className="border-b border-border bg-background">
        <div className="container py-8">
          <nav
            aria-label="Навигационная цепочка"
            className="flex items-center gap-1.5 text-sm text-muted-foreground"
          >
            <Link href="/" className="hover:text-primary">
              Главная
            </Link>
            <ChevronRight className="size-4" />
            <Link href="/catalog?cat=kabel-provod" className="hover:text-primary">
              Кабель и провод
            </Link>
            <ChevronRight className="size-4" />
            <span className="font-medium text-primary">ВВГ / АВВГ</span>
          </nav>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            Кабель ВВГ и АВВГ: купить в Шымкенте
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{DESCRIPTION}</p>
        </div>
      </div>

      <div className="container py-8">
        {products.length > 0 && (
          <>
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-primary">Позиции каталога</h2>
              <Link
                href="/catalog?cat=kabel-provod"
                className="text-sm font-medium text-signal-700 hover:underline"
              >
                Весь каталог кабеля и проводов →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {products.slice(0, CARD_LIMIT).map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i === 0} />
              ))}
            </div>
            {products.length > CARD_LIMIT && (
              <ProductPriceTable heading="Все сечения ВВГ и АВВГ с ценами" products={byName} />
            )}
          </>
        )}

        <div className="mt-12 max-w-3xl">
          <ContentBlocks blocks={content} />

          <BuyingFacts subject="Кабель ВВГ и АВВГ" />
          <ContentBlocks
            blocks={[
              {
                kind: "links",
                items: [
                  {
                    href: "/promyshlennye-kabeli/avvg",
                    label: "Кабель АВВГ: цены и сечения",
                  },
                  {
                    href: "/blog/kupit-vvgng-kazakhstan",
                    label: "Как заказать ВВГнг: маркировка, цена и документы",
                  },
                  {
                    href: "/kalkulyator-secheniya-kabelya",
                    label: "Калькулятор сечения кабеля по нагрузке",
                  },
                ],
              },
            ]}
          />

          <div className="mt-10">
            <h2 className="font-display text-xl font-semibold text-primary">Частые вопросы</h2>
            <div className="mt-4 space-y-4">
              {faq.map((item) => (
                <div key={item.q} className="rounded-lg border border-border p-4">
                  <p className="font-medium text-primary">{item.q}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </div>

          {article && (
            <div className="mt-8">
              <Link href={`/blog/${article.slug}`}>
                <Badge variant="muted" className="cursor-pointer hover:border-signal/60">
                  Статья: {article.title}
                </Badge>
              </Link>
            </div>
          )}

          <div className="mt-10 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display font-semibold text-primary">
                Нужен расчёт кабеля под проект?
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Пришлите спецификацию — уточним наличие, цену и срок поставки.
              </p>
            </div>
            <QuoteDialog triggerLabel="Запросить КП" />
          </div>
        </div>
      </div>
    </div>
  );
}
