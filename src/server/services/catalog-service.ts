import "server-only";

import { cache } from "react";
import { cached } from "@/lib/cached";

import { productRepository, categoryRepository, attributeRepository } from "@/server/repositories";
import {
  findCatalogPageIds,
  findPriceBoundsTenge,
  facetCategories,
  facetManufacturers,
  facetAttribute,
  type RawFacetRow,
} from "@/server/repositories/catalog-query";
import { toCatalogDTO } from "@/server/mappers/product";
import { withExamplePhotos } from "@/server/services/example-photo-service";
import type { CatalogProductDTO, CategoryDTO } from "@/server/dto";
import { resolveSearch, findSimilarProductIds } from "@/server/services/search-service";
import {
  emptyFilters,
  type CatalogFacets,
  type CatalogResult,
  type DynamicAttributeFacet,
} from "@/lib/catalog";
import type { AttributeDef, CatalogFilters, FacetOption } from "@/types/catalog";
import { PRODUCT_TYPE_KEY } from "@/lib/catalog-query-builder";
import { mergedCategorySlugs } from "@/config/category-merges";
import { compareCategoryTitles } from "@/lib/category-order";
import {
  CATEGORY_DEFAULT_FILTERS,
  CATEGORY_FILTERS,
  DOMINANT_CATEGORY_SHARE,
  NO_BRAND,
  NO_CATEGORY_FILTERS,
  type FilterKey,
} from "@/config/category-filters";
import { OTHER_TYPE } from "@/lib/catalog-taxonomy";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { catalogSeo } from "@/lib/catalog-seo";

const FIXED_FACET_KEYS = new Set<string>([
  "manufacturers",
  "material",
  "cores",
  "crossSection",
  "voltage",
]);

/** "2.5" → "2,5" (Russian decimal comma) for labels; the value itself stays machine-readable. */
function formatNumber(v: string): string {
  return v.replace(".", ",");
}

/** "Прочее" / "Без бренда" always go to the end of a list sorted by popularity. */
function sortOtherLast<T extends { value: string }>(options: T[], last = OTHER_TYPE): T[] {
  return [...options.filter((o) => o.value !== last), ...options.filter((o) => o.value === last)];
}

/**
 * CatalogService — orchestrates repositories + the SQL query layer
 * (server/repositories/catalog-query.ts). Uses React `cache` so a single
 * request reuses one DB round-trip for data shared across the page (all
 * categories/attribute defs), not the product listing itself, which is
 * always fetched per-filter-state — see catalog-query.ts for why.
 */

const CACHE_OPTIONS = {
  tags: [CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.brands],
};

const loadCategories = cache(
  cached(
    async (): Promise<CategoryDTO[]> => {
      const rows = await categoryRepository.findMany();
      return rows.map((c) => ({
        slug: c.slug,
        title: c.title,
        description: c.description,
        spec: c.spec,
        icon: c.icon,
        image: c.image,
      }));
    },
    ["catalog-categories-v1"],
    CACHE_OPTIONS
  )
);

const loadAttributes = cache(
  cached(
    async (): Promise<AttributeDef[]> => {
      const rows = await attributeRepository.findFilterable();
      return rows.map((a) => ({
        key: a.key,
        name: a.name,
        unit: a.unit,
        type: a.type,
        order: a.order,
      }));
    },
    ["catalog-attributes-v1"],
    CACHE_OPTIONS
  )
);

/**
 * Facet values in a STABLE order — numbers ascending, text alphabetically —
 * never by count: counts change with every other filter, and a list that
 * re-sorts itself under the cursor is hard to use.
 */
function toOptions(
  rows: RawFacetRow[],
  labeler: (v: string) => string,
  order: "asc" | "alpha" = "alpha"
): FacetOption<string>[] {
  const entries = rows.map((r) => ({ value: r.value, count: r.count, label: labeler(r.value) }));
  return order === "asc"
    ? entries.sort((a, b) => Number(a.value) - Number(b.value))
    : entries.sort((a, b) => a.label.localeCompare(b.label, "ru", { numeric: true }));
}

function toNumericOptions(
  rows: RawFacetRow[],
  labeler: (v: number) => string
): FacetOption<number>[] {
  return rows
    .map((r) => ({ value: Number(r.value), count: r.count, label: labeler(Number(r.value)) }))
    .sort((a, b) => a.value - b.value);
}

/**
 * Plain browsing — the whole catalog or one existing category, no search and no
 * filters. These are the URLs search engines crawl and most visitors open, and
 * there are few of them, so they are cached; every other combination is not.
 */
function isBrowse(filters: CatalogFilters): boolean {
  return catalogSeo(filters, true).indexable;
}

function browseFilters(category: string | null, page = 1): CatalogFilters {
  return { ...emptyFilters, categories: category ? [category] : [], page };
}

/** Without example photos: they have a cache of their own, which is skipped inside this one. */
const cachedBrowseQuery = cached(
  (category: string | null, page: number) =>
    catalogService.queryLive(browseFilters(category, page), false),
  ["catalog-browse-query-v2"],
  CACHE_OPTIONS
);

const cachedBrowseFacets = cached(
  (category: string | null) => catalogService.facetsLive(browseFilters(category)),
  ["catalog-browse-facets-v1"],
  CACHE_OPTIONS
);

/** Made-up category slugs and page numbers must not fill the cache. */
async function isKnownCategory(category: string | null): Promise<boolean> {
  return category === null || (await loadCategories()).some((c) => c.slug === category);
}

const MAX_CACHED_PAGE = 100;

async function browseQuery(category: string | null, page: number): Promise<CatalogResult> {
  if (page > MAX_CACHED_PAGE || !(await isKnownCategory(category))) {
    return catalogService.queryLive(browseFilters(category, page));
  }
  const result = await cachedBrowseQuery(category, page);
  return { ...result, items: await withExamplePhotos(result.items) };
}

async function browseFacets(category: string | null): Promise<CatalogFacets> {
  return (await isKnownCategory(category))
    ? cachedBrowseFacets(category)
    : catalogService.facetsLive(browseFilters(category));
}

export const catalogService = {
  loadCategories,
  loadAttributes,

  async getCategoryNames(): Promise<Record<string, string>> {
    const cats = await loadCategories();
    return Object.fromEntries(cats.map((c) => [c.slug, c.title]));
  },

  /**
   * Filtered + sorted + paginated result set for the catalog grid. The SQL
   * layer only decides which ids belong on this page, in what order — the
   * actual DTOs (price, availability, images) are built by the same
   * findByIds + toCatalogDTO pipeline every other listing uses, so this can
   * never disagree with the product page on what a price or stock badge is.
   */
  async query(filters: CatalogFilters = emptyFilters): Promise<CatalogResult> {
    return isBrowse(filters)
      ? browseQuery(filters.categories[0] ?? null, filters.page)
      : catalogService.queryLive(filters);
  },

  async queryLive(filters: CatalogFilters, examplePhotos = true): Promise<CatalogResult> {
    const q = filters.q.trim();
    const [{ ids, total, page, pageCount }, outcome] = await Promise.all([
      findCatalogPageIds(filters),
      q ? resolveSearch(q) : Promise.resolve(null),
    ]);
    const correctedQuery = outcome?.correctedQuery ?? null;
    if (ids.length === 0) {
      // Only a search that found nothing at all gets "похожие" — not a search narrowed to zero by filters.
      const fallback =
        q && outcome && outcome.ids.length === 0 ? await findSimilarProductIds(q, 8) : null;
      const similar = fallback ? await this.loadInOrder(fallback.ids) : [];
      return {
        items: [],
        total,
        page,
        pageCount,
        correctedQuery,
        similar,
        similarRelated: fallback?.related ?? false,
      };
    }
    const items = await this.loadInOrder(ids, examplePhotos);
    return { items, total, page, pageCount, correctedQuery };
  },

  async loadInOrder(ids: string[], examplePhotos = true): Promise<CatalogProductDTO[]> {
    if (ids.length === 0) return [];
    const rows = await productRepository.findByIds(ids);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const items = ids
      .map((id) => byId.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map(toCatalogDTO);
    return examplePhotos ? withExamplePhotos(items) : items;
  },

  /**
   * Header autocomplete: up to 3 categories that contain matches + the best
   * products, from the same engine as the catalog listing (so a suggestion
   * never disagrees with the results page).
   */
  async autocomplete(
    query: string,
    limit = 5
  ): Promise<{
    products: CatalogProductDTO[];
    categories: { slug: string; title: string; count: number }[];
    correctedQuery: string | null;
    total: number;
  }> {
    const q = query.trim();
    if (q.length < 2) return { products: [], categories: [], correctedQuery: null, total: 0 };
    const outcome = await resolveSearch(q);
    const [products, catRows] = await Promise.all([
      this.loadInOrder(outcome.ids.slice(0, limit)),
      outcome.ids.length
        ? productRepository.categoryCounts(outcome.ids.slice(0, 2000))
        : Promise.resolve([]),
    ]);
    const categories = catRows
      .filter((c) => !(c.slug in mergedCategorySlugs))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
    return {
      products,
      categories,
      correctedQuery: outcome.correctedQuery,
      total: outcome.ids.length,
    };
  },

  /** Best-matching products for a free-text query (landing pages, spec import). */
  async searchSuggestions(query: string, limit = 6): Promise<CatalogProductDTO[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    const outcome = await resolveSearch(q);
    return this.loadInOrder(outcome.ids.slice(0, limit));
  },

  /**
   * Facet options with live counts for the filter sidebar — each dimension's
   * count ignores its own active selection. Which dimensions are computed
   * and shown depends on the category (config/category-filters.ts): an
   * automatic-breaker listing gets ток/полюса/характеристика, not
   * материал/жилы.
   */
  async facets(filters: CatalogFilters = emptyFilters): Promise<CatalogFacets> {
    return isBrowse(filters)
      ? browseFacets(filters.categories[0] ?? null)
      : catalogService.facetsLive(filters);
  },

  async facetsLive(filters: CatalogFilters): Promise<CatalogFacets> {
    const [names, attributeDefs, categories, priceBounds] = await Promise.all([
      this.getCategoryNames(),
      loadAttributes(),
      facetCategories(filters),
      findPriceBoundsTenge(),
    ]);

    let scope: string | null = filters.categories.length === 1 ? filters.categories[0] : null;
    if (!scope && filters.categories.length === 0) {
      const total = categories.reduce((sum, c) => sum + c.count, 0);
      const top = [...categories].sort((a, b) => b.count - a.count)[0];
      if (top && total > 0 && top.count / total >= DOMINANT_CATEGORY_SHARE && filters.q.trim()) {
        scope = top.value;
      }
    }
    const layout: FilterKey[] = scope
      ? (CATEGORY_FILTERS[scope] ?? CATEGORY_DEFAULT_FILTERS)
      : NO_CATEGORY_FILTERS;
    const wants = (k: FilterKey) => layout.includes(k);
    const none = Promise.resolve([] as RawFacetRow[]);

    const [manufacturers, materials, cores, crossSections, voltages] = await Promise.all([
      wants("manufacturers") ? facetManufacturers(filters) : none,
      wants("material") ? facetAttribute(filters, "material", "materials") : none,
      wants("cores") ? facetAttribute(filters, "cores", "cores") : none,
      wants("crossSection") ? facetAttribute(filters, "crossSection", "crossSections") : none,
      wants("voltage") ? facetAttribute(filters, "voltage", "voltages") : none,
    ]);

    const defByKey = new Map(attributeDefs.map((d) => [d.key, d]));
    const dynamicKeys = layout.filter((k) => !FIXED_FACET_KEYS.has(k));
    const dynamicAttributes: DynamicAttributeFacet[] = (
      await Promise.all(
        dynamicKeys.map(async (key): Promise<DynamicAttributeFacet | null> => {
          const def = defByKey.get(key);
          if (!def && key !== PRODUCT_TYPE_KEY) return null;
          const rows = await facetAttribute(filters, key, `attr:${key}`);
          const numeric = def?.type === "NUMBER";
          const options = numeric
            ? toOptions(rows, (v) => formatNumber(v), "asc")
            : sortOtherLast(toOptions(rows, (v) => v));
          return { key, name: def?.name ?? "Тип", unit: def?.unit ?? null, options };
        })
      )
    ).filter((facet): facet is DynamicAttributeFacet => facet !== null && facet.options.length > 0);

    return {
      // Same consolidated-slugs hiding sitemap.ts and home-service.ts already
      // do — without it, an old slug with stray products (e.g. "Кабели")
      // shows up as a duplicate of the category that absorbed it.
      // Same order as the header's catalog menu (lib/category-order.ts) — fixed, so the list
      // never moves when a category is picked.
      categories: categories
        .filter((c) => !(c.value in mergedCategorySlugs))
        .map((c) => ({ value: c.value, count: c.count, label: names[c.value] ?? c.value }))
        .sort((a, b) => compareCategoryTitles(a.label, b.label)),
      manufacturers: sortOtherLast(
        toOptions(manufacturers, (v) => v),
        NO_BRAND
      ),
      materials: toOptions(materials, (v) => v),
      cores: toNumericOptions(cores, (v) => `${v} жил.`),
      crossSections: toNumericOptions(crossSections, (v) => `${formatNumber(String(v))} мм²`),
      voltages: toNumericOptions(voltages, (v) => `${formatNumber(String(v))} кВ`),
      dynamicAttributes,
      priceBounds,
      layout,
    };
  },

  async count(): Promise<number> {
    return productRepository.countPublished();
  },
};
