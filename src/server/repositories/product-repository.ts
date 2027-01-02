import "server-only";

import { prisma } from "@/lib/prisma";
import { productFeedSelect, productInclude, productListSelect } from "@/server/repositories/types";
import { rankSearchResults } from "@/lib/search/rank";
import { expandSeparatorVariants } from "@/lib/search/normalize";

/**
 * ProductRepository — the only place that talks to Prisma for products.
 * Returns raw Prisma rows; mapping to DTOs happens in the service layer.
 */
export const productRepository = {
  /** Lean rows for the catalog grid/facets — see productListSelect. */
  findMany() {
    return prisma.product.findMany({
      where: { published: true },
      select: productListSelect,
    });
  },

  /** One category's products with description and named attributes — for the Yandex feed. */
  findForFeed(categorySlug: string) {
    return prisma.product.findMany({
      where: { published: true, category: { slug: categorySlug } },
      select: productFeedSelect,
      orderBy: { sku: "asc" },
    });
  },

  /** Ids and titles only — product-family pages match on the title in code. */
  titlesByCategories(categorySlugs: string[]) {
    return prisma.product.findMany({
      where: { published: true, category: { slug: { in: categorySlugs } } },
      select: { id: true, title: true, category: { select: { slug: true } } },
    });
  },

  /** Title of a product that exists but is unpublished — for redirecting its old URL. */
  /** A product withdrawn from sale: enough to send its old address to similar goods. */
  findHiddenBySlug(slug: string) {
    return prisma.product.findFirst({
      where: { slug, published: false },
      select: { title: true, category: { select: { slug: true } } },
    });
  },

  async hasPublishedIn(categorySlug: string): Promise<boolean> {
    const row = await prisma.product.findFirst({
      where: { published: true, category: { slug: categorySlug } },
      select: { id: true },
    });
    return row !== null;
  },

  findBySlug(slug: string) {
    return prisma.product.findFirst({
      where: { slug, published: true },
      include: productInclude,
    });
  },

  /**
   * Candidate pool for "related products": the most popular items in the
   * category, capped so a large category doesn't pull hundreds of rows just
   * to pick the nearest few by spec distance in the service layer.
   */
  findByCategory(categorySlug: string, take = 50) {
    return prisma.product.findMany({
      where: { published: true, category: { slug: categorySlug } },
      select: productListSelect,
      orderBy: { popularity: "desc" },
      take,
    });
  },

  /**
   * Substring match across title/SKU/brand/category. Fetches a wider
   * popularity-ordered pool than `take` so an exact/prefix SKU match isn't
   * clipped out before rankSearchResults can surface it above merely-popular
   * matches (see rank.ts — a customer searching by article number expects
   * that exact part first).
   *
   * title/sku are also matched against every separator variant of the query
   * (see normalize.ts) — a cross-section like "4×2.5" is stored with the
   * multiplication sign, so "4x2.5"/"4х2.5"/"4*2.5" would otherwise find
   * nothing.
   */
  async search(query: string, take = 6) {
    const variants = expandSeparatorVariants(query);
    const rows = await prisma.product.findMany({
      where: {
        published: true,
        OR: [
          ...variants.map((v) => ({ title: { contains: v, mode: "insensitive" as const } })),
          ...variants.map((v) => ({ sku: { contains: v, mode: "insensitive" as const } })),
          { brand: { name: { contains: query, mode: "insensitive" } } },
          { category: { title: { contains: query, mode: "insensitive" } } },
        ],
      },
      select: productListSelect,
      orderBy: { popularity: "desc" },
      take: Math.max(take * 5, 30),
    });
    return rankSearchResults(rows, query).slice(0, take);
  },

  /** slug + updatedAt + primary image — the sitemap's one query for every published product's own URL entry. */
  async repeatedTitles(): Promise<string[]> {
    const rows = await prisma.product.groupBy({
      by: ["title"],
      where: { published: true },
      having: { title: { _count: { gt: 1 } } },
    });
    return rows.map((row) => row.title);
  },

  allSlugs() {
    return prisma.product.findMany({
      where: { published: true },
      select: {
        sku: true,
        slug: true,
        updatedAt: true,
        images: {
          where: { AND: [{ url: { not: null } }, { NOT: { url: "" } }] },
          select: { url: true },
          orderBy: { order: "asc" },
          take: 1,
        },
      },
    });
  },

  /** Lookup by a client-held id list (favorites, compare, recently viewed) — order is not guaranteed here, callers re-sort to match the input. */
  findByIds(ids: string[]) {
    if (ids.length === 0) return Promise.resolve([]);
    return prisma.product.findMany({
      where: { published: true, id: { in: ids } },
      select: productListSelect,
    });
  },

  /** Lookup by a pasted SKU list ("Быстрый заказ") — SKU is unique, so this is an exact-match-only lookup, no fuzzy title matching. */
  findBySkus(skus: string[]) {
    if (skus.length === 0) return Promise.resolve([]);
    return prisma.product.findMany({
      where: { published: true, sku: { in: skus } },
      select: productListSelect,
    });
  },

  /** How many of the given (search result) ids fall into each category — for the autocomplete's category row. */
  async categoryCounts(ids: string[]): Promise<{ slug: string; title: string; count: number }[]> {
    const rows = await prisma.product.groupBy({
      by: ["categoryId"],
      where: { id: { in: ids }, published: true },
      _count: { _all: true },
    });
    const cats = await prisma.category.findMany({
      where: { id: { in: rows.map((r) => r.categoryId) } },
      select: { id: true, slug: true, title: true },
    });
    const byId = new Map(cats.map((c) => [c.id, c]));
    return rows.flatMap((r) => {
      const c = byId.get(r.categoryId);
      return c ? [{ slug: c.slug, title: c.title, count: r._count._all }] : [];
    });
  },

  countPublished() {
    return prisma.product.count({ where: { published: true } });
  },

  /** Top-N by popularity — for the homepage's "popular products" section. */
  findTopPopular(limit: number) {
    return prisma.product.findMany({
      where: { published: true },
      select: productListSelect,
      orderBy: { popularity: "desc" },
      take: limit,
    });
  },
};
