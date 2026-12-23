import "server-only";

import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/prisma";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { OTHER_TYPE } from "@/lib/catalog-taxonomy";
import { logger } from "@/lib/logger";
import { pickExample } from "@/lib/example-photo-match";
import type { CatalogProductDTO, ProductDetailDTO } from "@/server/dto";
import { WRONG_PHOTO_SKUS } from "@/config/wrong-product-photos";

/**
 * For a product without its own photo: the photo of a closely matching product
 * of the same section and type (see pickExample), shown labelled "Фото для
 * примера". Photos the quality check flagged ("Нужно фото") are never used as
 * examples, nor are the catch-all "Прочее" types. Storefront listing and
 * product page only — never feeds, JSON-LD or social previews.
 */
const loadExamplePhotos = unstable_cache(
  async (): Promise<Record<string, string>> => {
    try {
      const missing = await prisma.$queryRaw<
        { id: string; categoryId: string; title: string; type: string }[]
      >`
        SELECT p.id, p."categoryId", p.title, v."valueString" AS type
        FROM "Product" p
        JOIN "AttributeValue" v ON v."productId" = p.id
        JOIN "Attribute" a ON a.id = v."attributeId" AND a.key = 'catalogType'
        WHERE p.published
          AND v."valueString" IS NOT NULL AND v."valueString" <> ${OTHER_TYPE}
          AND NOT EXISTS (
            SELECT 1 FROM "ProductImage" i WHERE i."productId" = p.id AND COALESCE(i.url, '') <> ''
          )`;
      if (missing.length === 0) return {};

      const candidates = await prisma.$queryRaw<
        {
          sku: string;
          categoryId: string;
          type: string;
          title: string;
          url: string;
          popularity: number;
        }[]
      >`
        SELECT p.sku, p."categoryId", v."valueString" AS type, p.title, i.url, p.popularity
        FROM "Product" p
        JOIN "AttributeValue" v ON v."productId" = p.id
        JOIN "Attribute" a ON a.id = v."attributeId" AND a.key = 'catalogType'
        JOIN LATERAL (
          SELECT url FROM "ProductImage"
          WHERE "productId" = p.id AND COALESCE(url, '') <> ''
          ORDER BY "order" LIMIT 1
        ) i ON true
        WHERE p.published
          AND (p."categoryId", v."valueString") IN (
            SELECT DISTINCT m."categoryId", m.type FROM jsonb_to_recordset(${JSON.stringify(
              missing.map((m) => ({ categoryId: m.categoryId, type: m.type }))
            )}::jsonb) AS m("categoryId" text, type text)
          )
          AND NOT EXISTS (
            SELECT 1 FROM "ProductReviewFlag" f
            WHERE f."productId" = p.id AND f.rule = 'photo' AND f."resolvedAt" IS NULL
          )`;

      const byGroup = new Map<string, typeof candidates>();
      for (const c of candidates) {
        if (WRONG_PHOTO_SKUS.has(c.sku)) continue; // its photo shows another cable
        const key = `${c.categoryId}|${c.type}`;
        byGroup.set(key, [...(byGroup.get(key) ?? []), c]);
      }
      const result: Record<string, string> = {};
      for (const m of missing) {
        const pick = pickExample(m.title, byGroup.get(`${m.categoryId}|${m.type}`) ?? []);
        if (pick) result[m.id] = pick.url;
      }
      return result;
    } catch (e) {
      // e.g. ProductReviewFlag not created yet on a fresh DB — just no examples.
      logger.error("example_photos.load_failed", { error: String(e) });
      return {};
    }
  },
  ["example-photos-v2"],
  { tags: [CACHE_TAGS.products], revalidate: 3600 }
);

export async function withExamplePhotos<T extends CatalogProductDTO>(items: T[]): Promise<T[]> {
  if (!items.some((p) => !p.image)) return items;
  const map = await loadExamplePhotos();
  return items.map((p) => {
    const url = p.image ? null : map[p.id];
    return url ? { ...p, image: url, imageIsExample: true } : p;
  });
}

export async function withExamplePhoto(
  product: ProductDetailDTO | null
): Promise<ProductDetailDTO | null> {
  if (!product || product.images.length > 0) return product;
  const url = (await loadExamplePhotos())[product.id];
  // `images` stays empty: JSON-LD and social previews must only carry the product's own photos.
  return url ? { ...product, image: url, imageIsExample: true } : product;
}
