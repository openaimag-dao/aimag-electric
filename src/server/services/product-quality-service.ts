import "server-only";

import { prisma } from "@/lib/prisma";
import { checkProduct } from "@/lib/catalog-quality-rules";
import { BRAND_DIRECTORY } from "@/config/brand-directory";
import { invalidateSearchIndex } from "@/server/services/search-service";

/**
 * Data-quality warnings for one product after an admin save (the same rules
 * as scripts/check-catalog.ts). Warnings only — the save already happened;
 * staff decide whether the contradiction is real.
 */
export async function productQualityWarnings(productId: string): Promise<string[]> {
  try {
    const p = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        sku: true,
        title: true,
        category: { select: { slug: true } },
        brand: { select: { name: true } },
        values: {
          select: { valueString: true, valueNumber: true, attribute: { select: { key: true } } },
        },
      },
    });
    if (!p) return [];
    const attr = (k: string) => p.values.find((v) => v.attribute.key === k);
    return checkProduct(
      {
        sku: p.sku,
        title: p.title,
        categorySlug: p.category.slug,
        brand: p.brand.name,
        material: attr("material")?.valueString ?? null,
        cores: attr("cores")?.valueNumber ?? null,
        crossSection: attr("crossSection")?.valueNumber ?? null,
        voltage: attr("voltage")?.valueNumber ?? null,
      },
      new Set(BRAND_DIRECTORY)
    ).map((i) => i.message);
  } catch {
    return [];
  } finally {
    // Any product edit can change titles/attributes the search index holds.
    invalidateSearchIndex();
  }
}
