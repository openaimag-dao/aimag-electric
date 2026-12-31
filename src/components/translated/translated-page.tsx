import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { PowerPriceTable } from "@/components/common/power-price-table";
import { ContentBlocks } from "@/components/common/content-blocks";
import { QuoteForm } from "@/components/common/quote-form";
import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";
import { availabilityLabels } from "@/config/catalog-sort";
import { siteConfig } from "@/config/site";
import type { TranslatedPage } from "@/config/translated-page";
import { translations } from "@/config/translations";
import { localePath, translatedAlternates, type TranslatedLocale } from "@/i18n/config";
import { buildFaqJsonLd } from "@/lib/faq-jsonld";
import { catalogPrice } from "@/lib/starting-price";
import { defaultOgImages } from "@/lib/og-image";
import { catalogService, landingService } from "@/server/services";
import { pageTitle } from "@/lib/product-seo-title";

export interface TranslatedPageProps {
  params: Promise<{ slug: string[] }>;
}

/** Items listed on a product-family page; the Russian page has all of them. */
const FAMILY_ITEMS = 30;

const familySlug = (page: TranslatedPage) => /^\/produkciya\/(.+)$/.exec(page.path)?.[1];

/** A family without enough catalog items has no Russian page, so it gets no translated one either. */
const findPage = cache(async (locale: TranslatedLocale, path: string) => {
  const { mainPages, productPages } = translations[locale];
  const page = [...productPages, ...mainPages].find((item) => item.path === `/${path}`);
  const family = page && familySlug(page);
  if (!family) return page;
  return (await landingService.live()).some((item) => item.slug === family) ? page : undefined;
});

export async function translatedPageMetadata(
  locale: TranslatedLocale,
  params: TranslatedPageProps["params"]
): Promise<Metadata> {
  const { ui, ogLocale } = translations[locale];
  const page = await findPage(locale, (await params).slug.join("/"));
  if (!page) return { title: ui.notFoundTitle };
  return {
    title: pageTitle(page.title),
    description: page.description,
    alternates: translatedAlternates(page.path, locale),
    openGraph: {
      images: defaultOgImages,
      title: page.title,
      description: page.description,
      url: `${siteConfig.url}${localePath(page.path, locale)}`,
      type: "website",
      locale: ogLocale,
    },
  };
}

/** Translated pages worth opening next: related families on a family page, the main pages elsewhere. */
async function relatedPages(
  locale: TranslatedLocale,
  page: TranslatedPage
): Promise<TranslatedPage[]> {
  const { mainPages, productPages } = translations[locale];
  const family = familySlug(page);
  if (!family) return mainPages.filter((other) => other !== page);
  const live = await landingService.live();
  const current = live.find((item) => item.slug === family);
  const hrefs = new Set([
    ...(current?.related.map((link) => link.href) ?? []),
    ...live
      .filter((item) => item.categories[0] === current?.categories[0])
      .map((item) => `/produkciya/${item.slug}`),
  ]);
  const livePaths = new Set(live.map((item) => `/produkciya/${item.slug}`));
  return [...productPages.filter((other) => livePaths.has(other.path)), ...mainPages].filter(
    (other) => other !== page && hrefs.has(other.path)
  );
}

async function loadProducts(page: TranslatedPage) {
  const family = familySlug(page);
  if (family) return landingService.products(family);
  const marks = page.products?.queries ?? [];
  const results = await Promise.all(
    marks.map(async (mark) => {
      const found = await catalogService.searchSuggestions(mark, 48);
      // Search also returns neighbours («ВВГ» finds АВВГ, lugs, other marks); keep the mark itself.
      const wholeMark = new RegExp(`^(?:кабель |провод )?${mark}`, "i");
      return found.filter((item) => wholeMark.test(item.title)).slice(0, 12 / marks.length);
    })
  );
  return results.flat();
}

export async function TranslatedPageView({
  locale,
  params,
}: TranslatedPageProps & { locale: TranslatedLocale }) {
  const { ui, dictionary } = translations[locale];
  const page = await findPage(locale, (await params).slug.join("/"));
  if (!page) notFound();
  const [products, related] = await Promise.all([loadProducts(page), relatedPages(locale, page)]);
  const listed = familySlug(page) ? products.slice(0, FAMILY_ITEMS) : products;
  const showPowerPrices = (await landingService.live()).some(
    (item) => item.powerPrices && item.slug === familySlug(page)
  );
  const allProductsHref = page.products?.href ?? page.path;

  return (
    <div className="bg-secondary/20">
      {page.faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildFaqJsonLd(page.faq)).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="border-b border-border bg-background">
        <div className="container py-8">
          <SeoBreadcrumbs
            label={ui.breadcrumbs}
            items={[
              { name: ui.home, href: localePath("/", locale) },
              ...(familySlug(page)
                ? [{ name: ui.productGroups, href: localePath("/produkciya", locale) }]
                : []),
              { name: page.name, href: localePath(page.path, locale) },
            ]}
          />
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            {page.h1}
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">{page.intro}</p>
        </div>
      </div>

      <div className="container grid gap-10 py-8 lg:grid-cols-[1fr_26rem]">
        <div className="min-w-0">
          {showPowerPrices && (
            <PowerPriceTable
              products={products}
              labels={{ ...ui.powerPrices, onRequest: dictionary["по запросу"] }}
            />
          )}
          {listed.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-semibold text-primary">{ui.catalogItems}</h2>
              <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium sm:px-4">{ui.colName}</th>
                      <th className="hidden px-4 py-2 font-medium sm:table-cell">
                        {ui.colAvailability}
                      </th>
                      <th className="px-3 py-2 text-right font-medium sm:px-4">{ui.colPrice}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listed.map((product) => (
                      <tr key={product.id} className="border-t border-border">
                        <td className="px-3 py-2.5 sm:px-4">
                          <Link
                            href={`/catalog/${product.slug}`}
                            lang="ru"
                            className="text-primary underline-offset-2 [overflow-wrap:anywhere] hover:text-signal-700 hover:underline"
                          >
                            {product.title}
                          </Link>
                        </td>
                        <td className="hidden whitespace-nowrap px-4 py-2.5 text-muted-foreground sm:table-cell">
                          {dictionary[availabilityLabels[product.availability]]}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums sm:px-4">
                          {product.price === null
                            ? dictionary["по запросу"]
                            : `${catalogPrice(product.title, product.price, dictionary["от {price}"])}/${dictionary[product.unit] ?? product.unit}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Link
                href={allProductsHref}
                className="mt-3 inline-block py-1.5 text-sm font-medium text-signal-700 hover:underline"
              >
                {ui.allItems}
              </Link>
            </section>
          )}

          <ContentBlocks blocks={page.content} />

          {page.faq.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-xl font-semibold text-primary">{ui.faq}</h2>
              <div className="mt-4 space-y-4">
                {page.faq.map((item) => (
                  <div key={item.q} className="rounded-lg border border-border bg-card p-4">
                    <h3 className="font-medium text-primary">{item.q}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <nav aria-label={ui.otherPages} className="mt-10">
            <h2 className="font-display text-xl font-semibold text-primary">{ui.seeAlso}</h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              {related.map((other) => (
                <li key={other.path}>
                  <Link
                    href={localePath(other.path, locale)}
                    className="inline-block py-1.5 text-signal-700 underline underline-offset-2"
                  >
                    {other.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={localePath("/produkciya", locale)}
                  className="inline-block py-1.5 text-signal-700 underline underline-offset-2"
                >
                  {ui.allProductGroups}
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <aside className="h-fit rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-display text-xl font-semibold text-primary">{page.cta.title}</h2>
          <p className="mb-6 mt-2 text-sm text-muted-foreground">{page.cta.text}</p>
          <QuoteForm defaultMessage={page.cta.message} />
        </aside>
      </div>
    </div>
  );
}
