import type { Metadata } from "next";
import Link from "next/link";

import { CategoryPhotoTile } from "@/components/catalog/category-tiles";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { QuoteForm } from "@/components/common/quote-form";
import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { isSecondaryCategory } from "@/config/category-filters";
import { siteConfig } from "@/config/site";
import { getHeroStats } from "@/config/stats";
import { translations } from "@/config/translations";
import { localePath, translatedAlternates, type TranslatedLocale } from "@/i18n/config";
import { defaultOgImages } from "@/lib/og-image";
import { homeService } from "@/server/services";
import { pageTitle } from "@/lib/product-seo-title";

export function translatedHomeMetadata(locale: TranslatedLocale): Metadata {
  const { ui, ogLocale } = translations[locale];
  const { title, description } = ui.homepage;
  return {
    title: pageTitle(title),
    description,
    alternates: translatedAlternates("/", locale),
    openGraph: {
      images: defaultOgImages,
      title,
      description,
      url: `${siteConfig.url}${localePath("/", locale)}`,
      type: "website",
      locale: ogLocale,
    },
  };
}

export async function TranslatedHome({ locale }: { locale: TranslatedLocale }) {
  const { ui, dictionary, mainPages } = translations[locale];
  const home = ui.homepage;
  const [categories, productCount] = await Promise.all([
    homeService.categoryCards(),
    homeService.productCount(),
  ]);
  const [catalogStat, regionStat] = getHeroStats(productCount);
  const tiles = [...categories]
    .sort(
      (a, b) =>
        Number(isSecondaryCategory(a.slug)) - Number(isSecondaryCategory(b.slug)) ||
        b.productCount - a.productCount
    )
    .slice(0, 8)
    .map((category) => ({ ...category, title: dictionary[category.title] ?? category.title }));

  return (
    <>
      <section className="bg-steel-950 text-white">
        <div className="container py-10 sm:py-20">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-signal">
            {home.eyebrow}
          </p>
          <h1 className="mt-4 max-w-4xl text-balance font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {home.h1}
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-steel-300 sm:text-lg">{home.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <QuoteDialog size="lg" />
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-steel-600 bg-transparent text-white hover:bg-steel-800 hover:text-white"
            >
              <Link href="/catalog">{home.toCatalog}</Link>
            </Button>
          </div>
          <p className="mt-6 text-sm text-steel-400">
            {home.stats(catalogStat.value, regionStat.value)}
          </p>
        </div>
      </section>

      {tiles.length > 0 && (
        <section className="border-b border-border bg-background py-12 sm:py-16">
          <div className="container">
            <SectionHeading
              eyebrow={dictionary["Каталог"]}
              title={home.sections}
              description={home.sectionsNote}
            />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-4">
              {tiles.map((category, i) => (
                <CategoryPhotoTile
                  key={category.slug}
                  category={category}
                  priority={i < 2}
                  countLabel={ui.countLabel}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-secondary/20 py-12 sm:py-16">
        <div className="container">
          <SectionHeading title={home.usefulPages} />
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mainPages.map((page) => (
              <li key={page.path}>
                <Link
                  href={localePath(page.path, locale)}
                  className="block h-full rounded-xl border border-border bg-card p-5 hover:border-signal/60"
                >
                  <span className="font-semibold text-primary">{page.name}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-steel-700">
                    {page.intro}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={localePath("/produkciya", locale)}
            className="mt-6 inline-block py-1.5 font-medium text-signal-700 hover:underline"
          >
            {home.allGroupsLink}
          </Link>
        </div>
      </section>

      <section className="border-y border-border bg-background py-12 sm:py-16">
        <div className="container">
          <SectionHeading title={home.howWeWork} />
          <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {home.steps.map((step, i) => (
              <li key={step.title}>
                <span className="font-mono text-sm font-semibold text-signal-700">{i + 1}</span>
                <h3 className="mt-1 font-semibold text-primary">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel-700">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="quote" className="bg-secondary/20 py-12 sm:py-16">
        <div className="container grid gap-8 lg:grid-cols-2">
          <SectionHeading title={home.quoteTitle} description={home.quoteText} />
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <QuoteForm />
          </div>
        </div>
      </section>
    </>
  );
}
