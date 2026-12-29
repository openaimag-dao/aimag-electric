import "server-only";

import { cache } from "react";
import { cached } from "@/lib/cached";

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

const CACHE_OPTIONS = { tags: [CACHE_TAGS.products, CACHE_TAGS.categories] };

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

/** Names of one category's products — shared by every page that picks from it. */
const loadTitles = cached(
  async (categorySlug: string): Promise<{ id: string; title: string }[]> =>
    (await productRepository.titlesByCategories([categorySlug])).map(({ id, title }) => ({
      id,
      title,
    })),
  ["landing-titles-v1"],
  CACHE_OPTIONS
);

const loadProducts = cached(
  async (ids: string[]): Promise<CatalogProductDTO[]> =>
    (await productRepository.findByIds(ids)).map(toCatalogDTO).sort(byUsefulness),
  ["landing-products-v1"],
  CACHE_OPTIONS
);

async function loadMatching(
  categorySlugs: string[],
  matches: (title: string) => boolean
): Promise<CatalogProductDTO[]> {
  const titles = (await Promise.all(categorySlugs.map((slug) => loadTitles(slug)))).flat();
  const ids = titles.filter((row) => matches(row.title)).map((row) => row.id);
  // Sorted, so the same set of products is the same cache entry.
  return ids.length ? loadProducts(ids.sort()) : [];
}

async function loadLandingProducts(slug: string): Promise<CatalogProductDTO[]> {
  const landing = productLandings.find((item) => item.slug === slug);
  if (!landing) return [];
  return loadMatching(landing.categories, (title) => matchesLanding(landing, title));
}

async function loadIndustrialCableProducts(slug: string): Promise<CatalogProductDTO[]> {
  const match = industrialCableMatch[slug];
  if (!match) return [];
  return loadMatching(["kabel-provod"], (title) => match.test(foldName(title)));
}

const loadCounts = cached(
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
  vvgProducts: cache(() =>
    loadMatching(["kabel-provod"], (title) => vvgCableMatch.test(foldName(title)))
  ),

  /** Families with enough real products to have a page, with their item counts. */
  live: cache(async (): Promise<(ProductLanding & { count: number })[]> => {
    const counts = await loadCounts();
    return productLandings
      .map((landing) => ({ ...landing, count: counts[landing.slug] ?? 0 }))
      .filter((landing) => landing.count >= MIN_LANDING_PRODUCTS);
  }),
};
