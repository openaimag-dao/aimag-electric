// force-dynamic: every underlying query (homeService.*) is already
// unstable_cache'd with its own revalidate window/tag, so this isn't about
// data freshness — it's so the page doesn't need DATABASE_URL at *build*
// time. Without it, `next build` tries to prerender "/" and fails outright
// on any environment that doesn't have DATABASE_URL set for the build step
// (e.g. this repo's Preview deployments today), rather than only failing at
// request time on that one environment.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { translatedAlternates } from "@/i18n/config";

import {
  Hero,
  Categories,
  FocusLinks,
  PopularProducts,
  Manufacturers,
  Features,
  Process,
  Articles,
  Cta,
} from "@/components/sections";
import { liveFocusGroups } from "@/config/focus-groups";
import { homeService, landingService } from "@/server/services";

const TITLE = "Кабель, изоляторы, трансформаторы в Шымкенте · AIMAG ELECTRIC";
const DESCRIPTION =
  "Кабель и провод, изоляторы, траверсы, опоры ВЛ и трансформаторы: каталог с ценами, запрос КП онлайн. Склад в Шымкенте, доставка по всему Казахстану.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: translatedAlternates("/", "ru"),
};

/**
 * AIMAG ELECTRIC — homepage. All catalog-driven sections (Hero links,
 * Categories, Popular products, Manufacturers) are sourced from the database
 * via homeService; static marketing sections (Features, Process, Articles)
 * remain in config as editorial content.
 *
 * No "Проекты" (case studies) section: it previously showed fabricated
 * client case studies (including a named real company) with no /projects
 * pages behind them. Removed rather than filled with invented content —
 * bring it back once there are real, published case studies to show.
 */
export default async function HomePage() {
  const [categoryCards, popular, brands, productCount, landings] = await Promise.all([
    homeService.categoryCards(),
    homeService.popularProducts(8),
    homeService.brands(),
    homeService.productCount(),
    landingService.live().catch(() => []),
  ]);

  return (
    <>
      <Hero categories={categoryCards} productCount={productCount} />
      <Categories categories={categoryCards} />
      <FocusLinks groups={liveFocusGroups(landings.map((l) => l.slug))} />
      <PopularProducts products={popular} />
      <Manufacturers brands={brands} />
      <Features />
      <Process />
      <Articles />
      <Cta />
    </>
  );
}
