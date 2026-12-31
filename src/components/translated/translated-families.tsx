import type { Metadata } from "next";
import Link from "next/link";

import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";
import { pageTitle } from "@/lib/product-seo-title";
import { siteConfig } from "@/config/site";
import { translations } from "@/config/translations";
import { localePath, translatedAlternates, type TranslatedLocale } from "@/i18n/config";
import { defaultOgImages } from "@/lib/og-image";
import { catalogService, landingService } from "@/server/services";

export function translatedFamiliesMetadata(locale: TranslatedLocale): Metadata {
  const { ui, ogLocale } = translations[locale];
  const { title, description } = ui.families;
  return {
    title: pageTitle(title),
    description,
    alternates: translatedAlternates("/produkciya", locale),
    openGraph: {
      images: defaultOgImages,
      title,
      description,
      url: `${siteConfig.url}${localePath("/produkciya", locale)}`,
      type: "website",
      locale: ogLocale,
    },
  };
}

export async function TranslatedFamilies({ locale }: { locale: TranslatedLocale }) {
  const { ui, dictionary, productPages } = translations[locale];
  const [landings, categoryNames] = await Promise.all([
    landingService.live(),
    catalogService.getCategoryNames(),
  ]);
  const families = landings.flatMap((landing) => {
    const page = productPages.find((item) => item.path === `/produkciya/${landing.slug}`);
    return page ? [{ page, category: landing.categories[0], count: landing.count }] : [];
  });
  const categories = [...new Set(families.map((family) => family.category))];

  return (
    <div className="container py-6 sm:py-10">
      <SeoBreadcrumbs
        label={ui.breadcrumbs}
        items={[
          { name: ui.home, href: localePath("/", locale) },
          { name: ui.productGroups, href: localePath("/produkciya", locale) },
        ]}
      />
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-primary sm:text-4xl">
        {ui.families.h1}
      </h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{ui.families.intro}</p>
      <div className="mt-8 space-y-8">
        {categories.map((category) => (
          <section key={category}>
            <h2 className="font-display text-lg font-semibold text-primary">
              {dictionary[categoryNames[category]] ?? categoryNames[category] ?? category}
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {families
                .filter((family) => family.category === category)
                .map(({ page, count }) => (
                  <li key={page.path}>
                    <Link
                      href={localePath(page.path, locale)}
                      className="flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-signal"
                    >
                      <span className="font-medium text-primary">{page.name}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">
                        {ui.itemsCount(count)}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
