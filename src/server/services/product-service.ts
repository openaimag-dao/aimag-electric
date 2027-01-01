import "server-only";

import { cache } from "react";
import { cached } from "@/lib/cached";

import { productRepository } from "@/server/repositories";
import { toDetailDTO, toCatalogDTO } from "@/server/mappers/product";
import { withExamplePhoto } from "@/server/services/example-photo-service";
import { isSubstitute, rankBySimilarity } from "@/lib/product-similarity";
import { crossSellPairsFor } from "@/config/cross-sell-categories";
import { roundRobinTake } from "@/lib/round-robin";
import { pickFitting } from "@/lib/cross-sell-fit";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { CatalogProductDTO, ProductDetailDTO } from "@/server/dto";

/**
 * Admin writes clear these tags at once; cached() itself notices what they
 * can't — a price's validity window or a direct database edit.
 */
const CACHE_OPTIONS = {
  tags: [CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.brands],
};

const loadProduct = cached(
  async (slug: string): Promise<ProductDetailDTO | null> => {
    const row = await productRepository.findBySlug(slug);
    return row ? toDetailDTO(row) : null;
  },
  ["product-detail-v5"],
  CACHE_OPTIONS
);

/** Popular items of a category — the pool for related, analogs and cross-sell. */
const loadCategoryPool = cache(
  cached(
    async (categorySlug: string): Promise<CatalogProductDTO[]> =>
      // Wide enough to hold the close matches, not only the most popular items.
      (await productRepository.findByCategory(categorySlug, 400)).map(toCatalogDTO),
    ["product-category-pool-v2"],
    CACHE_OPTIONS
  )
);

/** Names that more than one published product has. */
const loadRepeatedTitles = cached(
  () => productRepository.repeatedTitles(),
  ["product-repeated-titles-v1"],
  CACHE_OPTIONS
);

export const productService = {
  repeatedTitles: cache(loadRepeatedTitles),

  getBySlug: cache(async (slug: string) => withExamplePhoto(await loadProduct(slug))),

  async allSlugs(): Promise<string[]> {
    const rows = await productRepository.allSlugs();
    return rows.map((r) => r.slug);
  },

  /** Resolve a client-held list of product ids (favorites, compare, recently viewed) to live catalog data, most-recent-first as given by the caller. Silently drops ids that no longer exist or were unpublished. */
  async getByIds(ids: string[]): Promise<CatalogProductDTO[]> {
    if (ids.length === 0) return [];
    const rows = await productRepository.findByIds(ids);
    const byId = new Map(rows.map((r) => [r.id, toCatalogDTO(r)]));
    return ids.map((id) => byId.get(id)).filter((p): p is CatalogProductDTO => Boolean(p));
  },

  /** Resolve a pasted SKU list ("Быстрый заказ") to live catalog data — SKU is unique, exact match only. */
  async getBySkus(skus: string[]): Promise<CatalogProductDTO[]> {
    if (skus.length === 0) return [];
    const rows = await productRepository.findBySkus(skus);
    return rows.map(toCatalogDTO);
  },

  /** Related = same category, nearest by the category's filter parameters, excluding self. */
  async getRelated(product: CatalogProductDTO, limit = 4): Promise<CatalogProductDTO[]> {
    const pool = await loadCategoryPool(product.categorySlug);
    return rankBySimilarity(
      product,
      pool.filter((p) => p.slug !== product.slug)
    )
      .slice(0, limit)
      .map(({ similarity: _s, ...p }) => p);
  },

  /**
   * Analog engine: when a product is unavailable, find real in-stock
   * substitutes from the same category: same type and close on the
   * category's parameters (current, poles, leakage current, cross-section…,
   * see lib/product-similarity.ts). Returns [] when nothing in stock is close
   * enough — callers should only surface this for out-of-stock/on-order products.
   */
  async getAnalogsInStock(product: CatalogProductDTO, limit = 4): Promise<CatalogProductDTO[]> {
    const pool = await loadCategoryPool(product.categorySlug);
    return rankBySimilarity(
      product,
      pool.filter((p) => p.slug !== product.slug && p.availability === "in_stock")
    )
      .filter((p) => isSubstitute(p.similarity))
      .slice(0, limit)
      .map(({ similarity: _s, ...p }) => p);
  },

  /**
   * "С этим покупают" — popular products from the categories this
   * product's own category is typically installed alongside (see
   * cross-sell-categories.ts), not more of the same category (that's
   * getRelated above). [] when the category has no mapped pairing.
   */
  async getCrossSell(product: CatalogProductDTO, limit = 4): Promise<CatalogProductDTO[]> {
    const pairs = crossSellPairsFor(product.categorySlug, product.title);
    if (pairs.length === 0) return [];

    // Round-robin across the paired categories so one popular category
    // doesn't crowd out the others — e.g. with 3 paired categories and a
    // limit of 4, this still pulls from at least two of them.
    // Pull a wider pool per category and keep only items that fit this
    // product (same voltage class, close cross-section — see
    // cross-sell-fit.ts), so a house cable doesn't suggest a 10 kV arrester.
    const perCategory = Math.max(1, Math.ceil(limit / pairs.length));
    const lists = await Promise.all(
      pairs.map(async ({ slug, match }) => {
        const pool = await loadCategoryPool(slug);
        return pickFitting(
          product,
          match ? pool.filter((p) => match.test(p.title)) : pool,
          perCategory
        );
      })
    );
    return roundRobinTake(lists, limit);
  },
};
