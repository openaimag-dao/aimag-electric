import type { Metadata } from "next";
import Link from "next/link";

import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";
import { siteConfig } from "@/config/site";
import { kkPath, translatedAlternates } from "@/i18n/config";
import { kk } from "@/i18n/dictionaries/kk";
import { defaultOgImages } from "@/lib/og-image";
import { catalogService, landingService } from "@/server/services";
import { kkProductPages } from "@/config/kk-pages";

export const dynamic = "force-dynamic";

const TITLE = "Электротехника өнімдерінің танымал топтары — Шымкент";
const DESCRIPTION =
  "Оқшаулағыштар, траверстер, ТМГ және ток трансформаторлары, автоматтар, контакторлар, кабель муфталары: каталог бағалары және таңбалардың мағынасы.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: translatedAlternates("/produkciya", "kk"),
  openGraph: {
    images: defaultOgImages,
    title: TITLE,
    description: DESCRIPTION,
    url: `${siteConfig.url}${kkPath("/produkciya")}`,
    type: "website",
    locale: "kk_KZ",
  },
};

export default async function KazakhProductFamiliesPage() {
  const [landings, categoryNames] = await Promise.all([
    landingService.live(),
    catalogService.getCategoryNames(),
  ]);
  const families = landings.flatMap((landing) => {
    const page = kkProductPages.find((item) => item.path === `/produkciya/${landing.slug}`);
    return page ? [{ page, category: landing.categories[0], count: landing.count }] : [];
  });
  const categories = [...new Set(families.map((family) => family.category))];

  return (
    <div className="container py-6 sm:py-10">
      <SeoBreadcrumbs
        items={[
          { name: "Басты бет", href: "/kk" },
          { name: "Өнім топтары", href: kkPath("/produkciya") },
        ]}
      />
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-primary sm:text-4xl">
        Танымал өнім топтары
      </h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Әр бетте каталог тауарлары, таңбалардың мағынасы және өтінімге қажетті деректер тізімі бар.
      </p>
      <div className="mt-8 space-y-8">
        {categories.map((category) => (
          <section key={category}>
            <h2 className="font-display text-lg font-semibold text-primary">
              {kk[categoryNames[category]] ?? categoryNames[category] ?? category}
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {families
                .filter((family) => family.category === category)
                .map(({ page, count }) => (
                  <li key={page.path}>
                    <Link
                      href={kkPath(page.path)}
                      className="flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-signal"
                    >
                      <span className="font-medium text-primary">{page.name}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">{count} тауар</span>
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
