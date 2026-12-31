import type { Metadata } from "next";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { translatedAlternates } from "@/i18n/config";
import { defaultOgImages } from "@/lib/og-image";
import { catalogService, landingService } from "@/server/services";
import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";
import { pageTitle } from "@/lib/product-seo-title";

export const dynamic = "force-dynamic";

const TITLE = "Популярные группы электротехнической продукции";
const DESCRIPTION =
  "Изоляторы и зажимы ВЛ, разрядники и ОПН, трансформаторы ТОЛ и ТМГ, РС83, контакторы CJX2, автоматы ВА98: позиции каталога и расшифровка марок.";

export const metadata: Metadata = {
  title: pageTitle(TITLE),
  description: DESCRIPTION,
  alternates: translatedAlternates("/produkciya", "ru"),
  openGraph: {
    images: defaultOgImages,
    title: TITLE,
    description: DESCRIPTION,
    url: `${siteConfig.url}/produkciya`,
    type: "website",
  },
};

export default async function ProductFamiliesPage() {
  const [landings, categoryNames] = await Promise.all([
    landingService.live(),
    catalogService.getCategoryNames(),
  ]);
  const categories = [...new Set(landings.map((landing) => landing.categories[0]))];

  return (
    <div className="container py-6 sm:py-10">
      <SeoBreadcrumbs
        items={[
          { name: "Главная", href: "/" },
          { name: "Популярные группы", href: "/produkciya" },
        ]}
      />
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-primary sm:text-4xl">
        Популярные группы товаров
      </h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        На каждой странице — позиции каталога, расшифровка обозначений и список данных для заявки.
      </p>
      <div className="mt-8 space-y-8">
        {categories.map((category) => (
          <section key={category}>
            <h2 className="font-display text-lg font-semibold text-primary">
              {categoryNames[category] ?? category}
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {landings
                .filter((landing) => landing.categories[0] === category)
                .map((landing) => (
                  <li key={landing.slug}>
                    <Link
                      href={`/produkciya/${landing.slug}`}
                      className="flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-signal"
                    >
                      <span className="font-medium text-primary">{landing.name}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">
                        {landing.count} поз.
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
