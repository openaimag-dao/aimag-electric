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
 * can't be expressed as an ILIKE). Each search first reads a tiny catalog
 * "signature" (published count + last product change + synonyms' last
 * change) and rebuilds only when it moved — so a product created in the
 * admin, by a 1С import or on another serverless instance is searchable on
 * the next request, while the steady state costs one cheap query.
 * Building ~3k products takes ~100 ms and one query.
 */
let current: { index: SearchIndex; signature: string } | null = null;
let building: { promise: Promise<SearchIndex>; signature: string } | null = null;

export function invalidateSearchIndex() {
  current = null;
}

async function catalogSignature(): Promise<string> {
  const [p] = await prisma.$queryRaw<{ n: bigint; t: Date | null }[]>`
    SELECT COUNT(*)::bigint AS n, MAX("updatedAt") AS t FROM "Product" WHERE published = true`;
  let syn = "none"; // SearchSynonym not created yet — defaults are used
  try {
    const [r] = await prisma.$queryRaw<{ n: bigint; t: Date | null }[]>`
      SELECT COUNT(*)::bigint AS n, MAX("updatedAt") AS t FROM "SearchSynonym"`;
    syn = `${r.n}:${r.t?.getTime() ?? 0}`;
  } catch {
    /* keep "none" */
  }
  return `${p.n}:${p.t?.getTime() ?? 0}|${syn}`;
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
          select: { valueString: true },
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
        ...r.values.map((v) => v.valueString ?? ""),
      ].filter(Boolean),
    })),
    synonyms.map((g) => g.phrases)
  );
}

export async function getSearchIndex(): Promise<SearchIndex> {
  let signature: string;
  try {
    signature = await catalogSignature();
  } catch (e) {
    logger.error("search.signature_failed", { error: String(e) });
    signature = current?.signature ?? "unknown";
  }
  if (current && current.signature === signature) return current.index;
  if (!building || building.signature !== signature) {
    const promise = buildIndex().then((index) => {
      current = { index, signature };
      return index;
    });
    building = { promise, signature };
    promise
      .finally(() => {
        if (building?.promise === promise) building = null;
      })
      .catch(() => undefined); // the caller awaiting `promise` gets the error
  }
  return building.promise;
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
