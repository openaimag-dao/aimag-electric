import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/prisma";
import {
  buildSearchIndex,
  search,
  similarProducts,
  type SearchIndex,
  type SearchOutcome,
} from "@/lib/search/engine";
import { searchSynonymRepository } from "@/server/repositories/search-synonym-repository";
import { logger } from "@/lib/logger";

/**
 * Keeps one in-memory SearchIndex per server instance (see lib/search/engine.ts
 * for why in-memory: normalization, synonyms, typo tolerance and ranking
 * can't be expressed as an ILIKE). Rebuilt at most every INDEX_TTL_MS, or
 * immediately after an admin edit calls invalidateSearchIndex(). Building
 * ~3k products takes ~100 ms and one query.
 */
const INDEX_TTL_MS = 5 * 60_000;

let current: { index: SearchIndex; builtAt: number } | null = null;
let building: Promise<SearchIndex> | null = null;

export function invalidateSearchIndex() {
  current = null;
}

async function buildIndex(): Promise<SearchIndex> {
  const [rows, synonyms] = await Promise.all([
    prisma.product.findMany({
      where: { published: true },
      select: {
        id: true,
        sku: true,
        title: true,
        popularity: true,
        brand: { select: { name: true } },
        category: { select: { title: true } },
        stock: { select: { quantity: true } },
        values: {
          select: { valueString: true, attribute: { select: { key: true } } },
          where: { valueString: { not: null } },
        },
      },
    }),
    searchSynonymRepository.listGroups().catch((e) => {
      logger.error("search.synonyms_failed", { error: String(e) });
      return [];
    }),
  ]);
  return buildSearchIndex(
    rows.map((r) => ({
      id: r.id,
      sku: r.sku,
      title: r.title,
      popularity: r.popularity,
      inStock: r.stock.some((s) => s.quantity > 0),
      extra: [
        r.brand.name === "Без бренда" ? "" : r.brand.name,
        r.category.title,
        ...r.values
          .filter((v) => v.valueString && v.attribute.key !== "dataCheck")
          .map((v) => v.valueString!),
      ].filter(Boolean),
    })),
    synonyms.map((g) => g.phrases)
  );
}

export async function getSearchIndex(): Promise<SearchIndex> {
  if (current && Date.now() - current.builtAt < INDEX_TTL_MS) return current.index;
  if (!building) {
    building = buildIndex()
      .then((index) => {
        current = { index, builtAt: Date.now() };
        return index;
      })
      .finally(() => {
        building = null;
      });
  }
  // Serve the stale index while a rebuild is in flight, if there is one.
  return current?.index ?? building;
}

/** Per-request memoized: the listing, its count and every facet share one search run. */
export const resolveSearch = cache(async (query: string): Promise<SearchOutcome> => {
  const index = await getSearchIndex();
  return search(index, query.slice(0, 100));
});

export const findSimilarProductIds = cache(async (query: string, limit = 8) => {
  const index = await getSearchIndex();
  return similarProducts(index, query.slice(0, 100), limit);
});
