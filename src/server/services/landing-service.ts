import "server-only";

import { cache } from "react";
import { unstable_cache } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  foldName,
  industrialCableMatch,
  matchesLanding,
  MIN_LANDING_PRODUCTS,
  productLandings,
  type ProductLanding,
  vvgCableMatch,
} from "@/config/product-landings";
import { productRepository } from "@/server/repositories";
import { toCatalogDTO } from "@/server/mappers/product";
import type { CatalogProductDTO } from "@/server/dto";

const CACHE_OPTIONS = { tags: [CACHE_TAGS.products, CACHE_TAGS.categories], revalidate: 600 };

const AVAILABILITY_ORDER = { in_stock: 0, on_order: 1, out: 2 } as const;

/** Items a buyer can act on first: in stock, priced, with a photo; then by name. */
function byUsefulness(a: CatalogProductDTO, b: CatalogProductDTO): number {
  return (
    AVAILABILITY_ORDER[a.availability] - AVAILABILITY_ORDER[b.availability] ||
    Number(b.price !== null) - Number(a.price !== null) ||
    Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
    a.title.localeCompare(b.title, "ru", { numeric: true })
  );
}

async function loadMatching(
  categorySlugs: string[],
  matches: (title: string) => boolean
): Promise<CatalogProductDTO[]> {
  const titles = await productRepository.titlesByCategories(categorySlugs);
  const ids = titles.filter((row) => matches(row.title)).map((row) => row.id);
  const rows = await productRepository.findByIds(ids);
  return rows.map(toCatalogDTO).sort(byUsefulness);
}

const loadLandingProducts = unstable_cache(
  async (slug: string): Promise<CatalogProductDTO[]> => {
    const landing = productLandings.find((item) => item.slug === slug);
    if (!landing) return [];
    return loadMatching(landing.categories, (title) => matchesLanding(landing, title));
  },
  ["product-landing-v2"],
  CACHE_OPTIONS
);

const loadIndustrialCableProducts = unstable_cache(
  async (slug: string): Promise<CatalogProductDTO[]> => {
    const match = industrialCableMatch[slug];
    if (!match) return [];
    return loadMatching(["kabel-provod"], (title) => match.test(foldName(title)));
  },
  ["industrial-cable-products-v1"],
  CACHE_OPTIONS
);

const loadVvgProducts = unstable_cache(
  () => loadMatching(["kabel-provod"], (title) => vvgCableMatch.test(foldName(title))),
  ["vvg-products-v1"],
  CACHE_OPTIONS
);

const loadCounts = unstable_cache(
  async (): Promise<Record<string, number>> => {
    const slugs = [...new Set(productLandings.flatMap((landing) => landing.categories))];
    const rows = await productRepository.titlesByCategories(slugs);
    return Object.fromEntries(
      productLandings.map((landing) => [
        landing.slug,
        rows.filter(
          (row) =>
            landing.categories.includes(row.category.slug) && matchesLanding(landing, row.title)
        ).length,
      ])
    );
  },
  ["product-landing-counts-v2"],
  CACHE_OPTIONS
);

export const landingService = {
  products: cache((slug: string) => loadLandingProducts(slug)),

  industrialCableProducts: cache((slug: string) => loadIndustrialCableProducts(slug)),

  /** All ВВГ and АВВГ cables, for /kabeli-vvg-avvg. */
  vvgProducts: cache(() => loadVvgProducts()),

  /** Families with enough real products to have a page, with their item counts. */
  live: cache(async (): Promise<(ProductLanding & { count: number })[]> => {
    const counts = await loadCounts();
    return productLandings
      .map((landing) => ({ ...landing, count: counts[landing.slug] ?? 0 }))
      .filter((landing) => landing.count >= MIN_LANDING_PRODUCTS);
  }),
};
