import type { Prisma, PrismaClient } from "@prisma/client";

import {
  EXTRACTED_ATTRIBUTES,
  OTHER_TYPE,
  TYPE_RULES,
  capTypes,
  classifyType,
  extractParams,
} from "@/lib/catalog-taxonomy";
import { PRODUCT_TYPE_KEY } from "@/lib/catalog-query-builder";

/**
 * Fills the product "Тип" (attribute catalogType) and the filter parameters
 * that can be read from the title (ток, полюса, характеристика, марка,
 * жилы × сечение…) as ordinary AttributeValue rows, so the existing EAV
 * facets/filters pick them up. No new columns, no title changes.
 *
 * Safe by default:
 *  - dryRun → only reports what would change;
 *  - existing values are kept (manual edits win) unless `overwrite` is set;
 *    catalogType is the exception only when it still holds an old
 *    auto-value that is not in the current reference book.
 * Used by scripts/enrich-catalog.ts and the admin "Пересчитать типы" action.
 */

export interface EnrichmentOptions {
  dryRun: boolean;
  overwrite?: boolean;
}

export interface EnrichmentReport {
  products: number;
  valuesCreated: number;
  valuesUpdated: number;
  unmatched: { sku: string; title: string; category: string }[];
  typesPerCategory: Record<string, Record<string, number>>;
}

/** Attribute keys that already exist with their own UI (material/cores/…) are reused, not redefined. */
const SHARED_KEYS = ["material", "cores", "crossSection", "voltage"] as const;

export async function enrichCatalog(
  prisma: PrismaClient,
  opts: EnrichmentOptions
): Promise<EnrichmentReport> {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      sku: true,
      title: true,
      category: { select: { slug: true } },
      values: {
        select: {
          id: true,
          valueString: true,
          valueNumber: true,
          attribute: { select: { key: true } },
        },
      },
    },
  });

  // Attribute definitions
  const attrIdByKey = new Map<string, string>();
  const existingAttrs = await prisma.attribute.findMany({ select: { id: true, key: true } });
  for (const a of existingAttrs) attrIdByKey.set(a.key, a.id);
  if (!opts.dryRun) {
    for (const [key, def] of Object.entries(EXTRACTED_ATTRIBUTES)) {
      if (attrIdByKey.has(key)) continue;
      const row = await prisma.attribute.create({
        data: {
          key,
          name: def.name,
          type: def.type,
          unit: def.unit,
          order: def.order,
          filterable: true,
        },
      });
      attrIdByKey.set(key, row.id);
    }
  }

  // Types: rule-based categories keep their rule names; others get a capped generic word.
  const classified = products.map((p) => ({
    p,
    ...classifyType(p.title, p.category.slug),
    params: extractParams(p.title, p.category.slug),
  }));
  const genericByCategory = new Map<string, Map<string, string>>();
  for (const slug of new Set(classified.map((c) => c.p.category.slug))) {
    if (TYPE_RULES[slug]) continue;
    genericByCategory.set(
      slug,
      capTypes(classified.filter((c) => c.p.category.slug === slug).map((c) => c.type))
    );
  }

  const report: EnrichmentReport = {
    products: products.length,
    valuesCreated: 0,
    valuesUpdated: 0,
    unmatched: [],
    typesPerCategory: {},
  };

  // The full reference book of each category, so an old auto-type is recognised as
  // stale regardless of the order products are processed in.
  const typeOf = (c: (typeof classified)[number]) =>
    genericByCategory.get(c.p.category.slug)?.get(c.type) ?? c.type;
  const typesBySlug = new Map<string, Set<string>>();
  for (const c of classified) {
    const slug = c.p.category.slug;
    typesBySlug.set(slug, (typesBySlug.get(slug) ?? new Set()).add(typeOf(c)));
  }

  // New values are written in one go: a first run over the catalog adds hundreds of rows.
  const toCreate: Prisma.AttributeValueCreateManyInput[] = [];
  for (const c of classified) {
    const slug = c.p.category.slug;
    const type = typeOf(c);
    const perCat = (report.typesPerCategory[slug] ??= {});
    perCat[type] = (perCat[type] ?? 0) + 1;
    if (type === OTHER_TYPE)
      report.unmatched.push({ sku: c.p.sku, title: c.p.title, category: slug });

    const wanted: Record<string, string | number> = { [PRODUCT_TYPE_KEY]: type };
    for (const [k, v] of Object.entries(c.params)) if (v !== undefined) wanted[k] = v;

    const current = new Map(c.p.values.map((v) => [v.attribute.key, v]));
    const validTypes = typesBySlug.get(slug)!;
    for (const [key, value] of Object.entries(wanted)) {
      const attributeId = attrIdByKey.get(key);
      const existing = current.get(key);
      const isNumber = typeof value === "number";
      if (existing) {
        const same = isNumber ? existing.valueNumber === value : existing.valueString === value;
        if (same) continue;
        const staleAutoType =
          key === PRODUCT_TYPE_KEY &&
          existing.valueString != null &&
          // "Прочее" only means "no rule matched yet": a recognised type always replaces it.
          (existing.valueString === OTHER_TYPE || !validTypes.has(existing.valueString));
        // Shared engineering fields (material, cores…) are never overwritten here:
        // a mismatch there is a data-quality finding for check-catalog, not an auto-fix.
        if ((SHARED_KEYS as readonly string[]).includes(key) || (!opts.overwrite && !staleAutoType))
          continue;
        report.valuesUpdated++;
        if (!opts.dryRun) {
          await prisma.attributeValue.update({
            where: { id: existing.id },
            data: isNumber
              ? { valueNumber: value, valueString: null }
              : { valueString: value, valueNumber: null },
          });
        }
      } else {
        report.valuesCreated++;
        if (!opts.dryRun && attributeId) {
          toCreate.push({
            productId: c.p.id,
            attributeId,
            ...(isNumber ? { valueNumber: value } : { valueString: value }),
          });
        }
      }
    }
  }
  if (toCreate.length) {
    await prisma.attributeValue.createMany({ data: toCreate, skipDuplicates: true });
  }
  return report;
}
