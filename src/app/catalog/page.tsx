// Cached like every other DB-backed page here: admin writes call
// revalidatePath("/catalog") (see server/actions/admin/*), so there's no
// need to force a fresh render — and re-render — on every single request.

import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListChecks } from "lucide-react";
import { notFound } from "next/navigation";

import { siteConfig } from "@/config/site";
import { defaultOgImages } from "@/lib/og-image";
import { categorySeo } from "@/config/category-seo";
import { articles } from "@/config/articles";
import { buildFaqJsonLd } from "@/lib/faq-jsonld";
import { CatalogView } from "@/components/catalog/catalog-view";
import { CatalogSkeleton } from "@/components/catalog/catalog-skeleton";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { BuyingFacts } from "@/components/common/buying-facts";
import { ContentBlocks } from "@/components/common/content-blocks";
import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { catalogService, homeService, landingService } from "@/server/services";
import { CategoryTiles } from "@/components/catalog/category-tiles";
import { activeFilterCount } from "@/lib/catalog";
import { sortCategories } from "@/lib/category-order";
import { mergedCategorySlugs } from "@/config/category-merges";
import { searchParamsToFilters } from "@/lib/catalog-url";
import { catalogSeo } from "@/lib/catalog-seo";
import { pageTitle } from "@/lib/product-seo-title";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const DEFAULT_TITLE = "Каталог электротехнической продукции";
const DEFAULT_DESCRIPTION =
  "Кабели, провода, изоляторы, арматура СИП, муфты, автоматы и высоковольтное оборудование. Фильтры по производителю, материалу, сечению и напряжению, цены и наличие.";

/**
 * `?cat=` selects a single category (see sitemap.ts, which emits one URL per
 * category) — give that URL its own title/description/canonical instead of
 * reusing the generic catalog metadata for every category variant.
 */
/** A single, comma-free `cat` value selects one category for SEO purposes — multi-category selection (chips) falls back to the generic catalog metadata. */
function singleCategorySlug(sp: Record<string, string | string[] | undefined>): string | null {
  const categories = searchParamsToFilters(sp).categories;
  return categories.length === 1 ? categories[0] : null;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const filters = searchParamsToFilters(sp);
  const cat = singleCategorySlug(sp);
  const category = cat ? (await catalogService.loadCategories()).find((c) => c.slug === cat) : null;
  const seo = cat ? categorySeo[cat] : undefined;

  const baseTitle = seo?.metaTitle ?? (category ? `${category.title} — каталог` : DEFAULT_TITLE);
  const title = filters.page > 1 ? `${baseTitle} — страница ${filters.page}` : baseTitle;
  const description =
    seo?.metaDescription ??
    category?.description ??
    (category
      ? `${category.title}: цены, наличие и характеристики в каталоге AIMAG ELECTRIC.`
      : DEFAULT_DESCRIPTION);
  const { canonical, robots } = catalogSeo(filters, Boolean(category));

  return {
    title: pageTitle(title),
    description,
    alternates: { canonical },
    robots,
    openGraph: {
      images: defaultOgImages,
      title,
      description,
      url: `${siteConfig.url}${canonical}`,
      type: "website",
    },
  };
}

export default async function CatalogPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const filters = searchParamsToFilters(sp);
  const cat = singleCategorySlug(sp);
  // The plain catalog (header "Каталог") opens with photo tiles of every section.
  const showSectionTiles = activeFilterCount(filters) === 0 && filters.page === 1;
  const [result, facets, categories, total, landings, categoryCards] = await Promise.all([
    catalogService.query(filters),
    catalogService.facets(filters),
    catalogService.loadCategories(),
    homeService.productCount(),
    landingService.live(),
    showSectionTiles ? homeService.categoryCards() : Promise.resolve([]),
  ]);
  const sectionTiles = sortCategories(
    categoryCards.filter((c) => !(c.slug in mergedCategorySlugs) && c.productCount > 0)
  );
  // The query layer clamps page numbers for UI callers; an out-of-range URL
  // must not expose an unlimited number of copies of the last page to crawlers.
  if (filters.page > result.pageCount) notFound();
  const category = cat ? categories.find((c) => c.slug === cat) : null;
  const showCategoryContent =
    catalogSeo(filters, Boolean(category)).indexable && filters.page === 1;
  const seo = cat ? categorySeo[cat] : undefined;
  const seoArticles = seo
    ? seo.relatedArticles.flatMap((slug) => {
        const article = articles.find((item) => item.slug === slug);
        return article ? [article] : [];
      })
    : [];
  const categoryLandings = category
    ? landings.filter((landing) => landing.categories[0] === category.slug)
    : [];
  const faqLd = seo ? buildFaqJsonLd(seo.faq) : null;

  // Secondary blocks live under the first row of products so the products themselves
  // are on the first screen (desktop and phone).
  const afterFirstRow =
    (showCategoryContent && seoArticles.length > 0) || category ? (
      <div className="grid gap-3 md:grid-cols-2">
        {showCategoryContent && seoArticles.length > 0 && (
          <nav
            aria-label="Руководства по категории"
            className="rounded-xl border border-border bg-card p-4"
          >
            <p className="text-sm font-semibold text-primary">Что подготовить для заказа</p>
            <ul className="mt-2 space-y-1">
              {seoArticles.slice(0, 3).map((article) => (
                <li key={article.slug}>
                  <Link
                    href={`/blog/${article.slug}`}
                    className="inline-block py-1.5 text-sm text-signal-700 underline underline-offset-2"
                  >
                    {article.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {category && (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-primary">Нужна помощь с подбором?</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Пришлите характеристики, количество и город — подберём и посчитаем КП.
              </p>
            </div>
            <QuoteDialog
              triggerLabel="Запросить подбор"
              size="sm"
              className="shrink-0"
              defaultTitle={`Подбор: ${category.title}`}
              defaultMessage={`Нужен подбор продукции из раздела «${category.title}».`}
            />
          </div>
        )}
      </div>
    ) : null;

  return (
    <div className="bg-secondary/20">
      {/* Page header */}
      <div className="border-b border-border bg-background">
        <div className="container py-4 sm:py-6">
          {/* Phones: the category chips below already lead back, and every line
              here pushes the first product further down the screen. */}
          <div className="max-sm:hidden">
            <SeoBreadcrumbs
              items={
                category
                  ? [
                      { name: "Главная", href: "/" },
                      { name: "Каталог", href: "/catalog" },
                      { name: category.title, href: `/catalog?cat=${category.slug}` },
                    ]
                  : [
                      { name: "Главная", href: "/" },
                      { name: "Каталог", href: "/catalog" },
                    ]
              }
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 sm:mt-3 sm:flex">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-4xl">
                {filters.q.trim() && !category
                  ? `Поиск: «${filters.q.trim()}»`
                  : category
                    ? category.title
                    : "Каталог продукции"}
              </h1>
              {/* On a plain search the catalog blurb ("3089 позиций…") read as the
                  number of hits; the real count is in the results bar below. */}
              {!(filters.q.trim() && !category) && (
                <p className="mt-1 line-clamp-1 max-w-2xl text-sm text-muted-foreground sm:mt-2 sm:line-clamp-none sm:text-base">
                  {category?.description ??
                    `${category ? result.total : total} позиций для энергетики, строительства и промышленности. Фильтруйте по параметрам и запрашивайте КП в один клик.`}
                </p>
              )}
            </div>
            <Link
              href="/quick-order"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-primary shadow-sm transition-colors hover:border-signal hover:bg-signal/10 max-sm:hidden"
            >
              <ListChecks className="size-4 text-signal-700" aria-hidden="true" />
              Заказ по списку артикулов
            </Link>
          </div>

          {showCategoryContent && categoryLandings.length > 0 && (
            <nav aria-label="Популярные группы категории" className="mt-3">
              <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                {categoryLandings.map((landing) => (
                  <li key={landing.slug} className="shrink-0">
                    <Link
                      href={`/produkciya/${landing.slug}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm text-primary transition-colors hover:border-signal hover:bg-signal/10"
                    >
                      {landing.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>

      {/* Catalog body */}
      <div className="container py-4 sm:py-8">
        {sectionTiles.length > 0 && (
          <>
            <CategoryTiles categories={sectionTiles} />
            <h2 className="mb-4 font-display text-lg font-semibold text-primary sm:text-xl">
              Все товары
            </h2>
          </>
        )}
        <Suspense fallback={<CatalogSkeleton />}>
          <CatalogView
            items={result.items}
            total={result.total}
            page={result.page}
            pageCount={result.pageCount}
            facets={facets}
            correctedQuery={result.correctedQuery}
            similar={result.similar}
            similarRelated={result.similarRelated}
            afterFirstRow={afterFirstRow}
          />
        </Suspense>
      </div>

      {seo && showCategoryContent && (
        <div className="border-t border-border bg-background">
          <div className="container max-w-3xl py-10">
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
            />
            <ContentBlocks blocks={seo.content} />

            {category && <BuyingFacts subject={category.title} supply={`${result.total} поз.`} />}

            {seo.faq.length > 0 && (
              <div className="mt-10">
                <h2 className="font-display text-xl font-semibold text-primary">Частые вопросы</h2>
                <div className="mt-4 space-y-4">
                  {seo.faq.map((item) => (
                    <div key={item.q} className="rounded-lg border border-border p-4">
                      <p className="font-medium text-primary">{item.q}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(seoArticles.length > 0 || seo.relatedPages.length > 0) && (
              <div className="mt-10 flex flex-wrap gap-2">
                {seoArticles.map((a) => (
                  <Link key={a.slug} href={`/blog/${a.slug}`}>
                    <Badge variant="muted" className="cursor-pointer hover:border-signal/60">
                      Статья: {a.title}
                    </Badge>
                  </Link>
                ))}
                {seo.relatedPages.map((p) => (
                  <Link key={p.href} href={p.href}>
                    <Badge variant="muted" className="cursor-pointer hover:border-signal/60">
                      {p.label}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
