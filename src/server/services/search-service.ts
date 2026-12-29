import "server-only";

import { cache } from "react";

import { cached } from "@/lib/cached";
import { CACHE_TAGS } from "@/lib/cache-tags";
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
 * Building ~3k products takes ~100 ms. The products come from the shared
 * cache: a new server instance starts many times a day, and each one used to
 * read the whole catalog from the database.
 */
let current: { index: SearchIndex; signature: string } | null = null;
let building: { promise: Promise<SearchIndex>; signature: string } | null = null;

export function invalidateSearchIndex() {
  current = null;
}

async function catalogSignature(): Promise<{ signature: string; count: number }> {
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
  return { signature: `${p.n}:${p.t?.getTime() ?? 0}|${syn}`, count: Number(p.n) };
}

/** Keeps each cache entry well under the 2 MB limit. */
const CHUNK = 1000;

/** The signature is only part of the key: a changed catalog is read again at once. */
const loadSearchRows = cached(
  async (_signature: string, chunk: number) => {
    const rows = await prisma.product.findMany({
      where: { published: true },
      orderBy: { id: "asc" },
      skip: chunk * CHUNK,
      take: CHUNK,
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
    });
    return rows.map((r) => ({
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
    }));
  },
  ["search-rows-v1"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.brands] }
);

async function buildIndex(signature: string, count: number): Promise<SearchIndex> {
  const chunks = Array.from({ length: Math.ceil(count / CHUNK) }, (_, i) => i);
  const [rows, synonyms] = await Promise.all([
    Promise.all(chunks.map((i) => loadSearchRows(signature, i))),
    searchSynonymRepository.listGroups().catch((e) => {
      logger.error("search.synonyms_failed", { error: String(e) });
      return [];
    }),
  ]);
  return buildSearchIndex(
    rows.flat(),
    synonyms.map((g) => g.phrases)
  );
}

export async function getSearchIndex(): Promise<SearchIndex> {
  let signature: string;
  let count: number;
  try {
    ({ signature, count } = await catalogSignature());
  } catch (e) {
    logger.error("search.signature_failed", { error: String(e) });
    if (!current) throw e;
    return current.index;
  }
  if (current && current.signature === signature) return current.index;
  if (!building || building.signature !== signature) {
    const promise = buildIndex(signature, count).then((index) => {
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
