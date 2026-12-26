import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { siteConfig } from "@/config/site";
import { isTranslatedPath, translatedAlternates } from "@/i18n/config";
import { defaultOgImages } from "@/lib/og-image";
import { availabilityLabels } from "@/config/catalog-sort";
import { buildFaqJsonLd } from "@/lib/faq-jsonld";
import { formatTenge } from "@/lib/money";
import { catalogService, landingService } from "@/server/services";
import { ProductCard } from "@/components/catalog/product-card";
import { BuyingFacts } from "@/components/common/buying-facts";
import { PowerPriceTable } from "@/components/common/power-price-table";
import { ContentBlocks } from "@/components/common/content-blocks";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";

export const dynamic = "force-dynamic";

/** Cards shown with photos; every item, including these, is linked in the table below. */
const CARD_LIMIT = 12;

/** Some catalog prices are a few tenge — clearly data-entry leftovers, not a price to advertise. */
const MIN_ADVERTISED_PRICE = 100;

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function findLanding(slug: string) {
  return (await landingService.live()).find((landing) => landing.slug === slug);
}

const json = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const landing = await findLanding((await params).slug);
  if (!landing) return { title: "Страница не найдена" };
  const path = `/produkciya/${landing.slug}`;
  return {
    title: { absolute: landing.title },
    description: landing.description,
    alternates: isTranslatedPath(path) ? translatedAlternates(path, "ru") : { canonical: path },
    openGraph: {
      images: defaultOgImages,
      title: landing.title,
      description: landing.description,
      url: `${siteConfig.url}${path}`,
      type: "website",
    },
  };
}

export default async function ProductLandingPage({ params }: PageProps) {
  const landing = await findLanding((await params).slug);
  if (!landing) notFound();

  const [products, live, categoryNames] = await Promise.all([
    landingService.products(landing.slug),
    landingService.live(),
    catalogService.getCategoryNames(),
  ]);
  const inStock = products.filter((product) => product.availability === "in_stock").length;
  const prices = products.flatMap((product) => (product.price === null ? [] : [product.price]));
  const priceFrom = prices.length ? Math.min(...prices) : null;
  const liveSlugs = new Set(live.map((item) => `/produkciya/${item.slug}`));
  const related = landing.related.filter(
    ({ href }) => !href.startsWith("/produkciya/") || liveSlugs.has(href)
  );
  const [homeCategory] = landing.categories;
  const homeCategoryName = categoryNames[homeCategory];

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: landing.h1,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: product.title,
      url: `${siteConfig.url}/catalog/${product.slug}`,
    })),
  };

  return (
    <div className="bg-secondary/20">
      <script type="application/ld+json" dangerouslySetInnerHTML={json(itemListLd)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={json(buildFaqJsonLd(landing.faq))}
      />

      <div className="border-b border-border bg-background">
        <div className="container py-4 sm:py-8">
          <SeoBreadcrumbs
            items={[
              { name: "Главная", href: "/" },
              ...(homeCategoryName
                ? [{ name: homeCategoryName, href: `/catalog?cat=${homeCategory}` }]
                : [{ name: "Каталог", href: "/catalog" }]),
              { name: landing.name, href: `/produkciya/${landing.slug}` },
            ]}
          />
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-primary sm:text-4xl">
            {landing.h1}
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">{landing.intro}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <QuoteDialog
              triggerLabel="Запросить КП"
              size="lg"
              defaultMessage={`Прошу рассчитать: ${landing.name}.\nМарки и параметры: \nКоличество: \nГород доставки: `}
            />
            <p className="text-sm text-steel-700">
              В каталоге: {products.length} поз.
              {inStock > 0 && `, в наличии ${inStock}`}
              {priceFrom !== null &&
                priceFrom >= MIN_ADVERTISED_PRICE &&
                `, цены от ${formatTenge(priceFrom)} с НДС`}
            </p>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {landing.powerPrices && (
          <PowerPriceTable
            products={products}
            labels={{
              heading: "Цены на ТМГ и ТСЛ по мощности",
              power: "Мощность, кВА",
              oil: "ТМГ масляный",
              dry: "ТСЛ сухой",
              onRequest: "по запросу",
              note: "Цены каталога с НДС 16% за штуку, без доставки. Если исполнений несколько, показана меньшая цена.",
            }}
          />
        )}
        <h2 className="font-display text-xl font-semibold text-primary">Позиции каталога</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {products.slice(0, CARD_LIMIT).map((product, i) => (
            <ProductCard key={product.id} product={product} priority={i === 0} />
          ))}
        </div>

        {products.length > CARD_LIMIT && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold text-primary">
              Все позиции с ценами
            </h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium sm:px-4">Наименование</th>
                    <th className="hidden px-4 py-2 font-medium sm:table-cell">Наличие</th>
                    <th className="px-3 py-2 text-right font-medium sm:px-4">Цена с НДС</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-t border-border">
                      <td className="px-3 py-2.5 sm:px-4">
                        <Link
                          href={`/catalog/${product.slug}`}
                          prefetch={false}
                          className="text-primary underline-offset-2 [overflow-wrap:anywhere] hover:text-signal-700 hover:underline"
                        >
                          {product.title}
                        </Link>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-2.5 text-muted-foreground sm:table-cell">
                        {availabilityLabels[product.availability]}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums sm:px-4">
                        {product.price === null
                          ? "по запросу"
                          : `${formatTenge(product.price)}/${product.unit}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div className="mt-12 max-w-3xl">
          <ContentBlocks blocks={landing.content} />

          <BuyingFacts
            subject={landing.name}
            supply={[
              `${products.length} поз.`,
              inStock > 0 ? `в наличии ${inStock}` : "",
              priceFrom !== null && priceFrom >= MIN_ADVERTISED_PRICE
                ? `цены от ${formatTenge(priceFrom)} с НДС`
                : priceFrom === null
                  ? "цена по заявке"
                  : "",
            ]
              .filter(Boolean)
              .join(", ")}
          />

          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold text-primary">Частые вопросы</h2>
            <div className="mt-4 space-y-4">
              {landing.faq.map((item) => (
                <div key={item.q} className="rounded-lg border border-border bg-card p-4">
                  <h3 className="font-medium text-primary">{item.q}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          <nav aria-label="Связанные разделы" className="mt-10">
            <h2 className="font-display text-xl font-semibold text-primary">Смотрите также</h2>
            <ul className="mt-3 space-y-1">
              {related.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-1.5 text-signal-700 underline underline-offset-2"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  );
}
