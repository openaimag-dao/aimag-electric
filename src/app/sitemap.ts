import type { MetadataRoute } from "next";
import { cached } from "@/lib/cached";

import { industrialCablePages } from "@/config/industrial-cable-pages";
import { DELIVERY_CITIES } from "@/config/delivery-cities";
import { siteConfig } from "@/config/site";
import { productRepository, categoryRepository } from "@/server/repositories";
import { PRODUCT_LANDINGS_UPDATED } from "@/config/product-landings";
import { landingService } from "@/server/services";
import { localePath, translatedPaths } from "@/i18n/config";
import { translations } from "@/config/translations";
import { articles } from "@/config/articles";
import { mergedCategorySlugs } from "@/config/category-merges";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { productImageUrls } from "@/lib/product-jsonld";
import { WRONG_PHOTO_SKUS } from "@/config/wrong-product-photos";

export const dynamic = "force-dynamic";

/** Static marketing/legal pages with no dynamic data — every one of these is a real route under src/app. */
const STATIC_PAGES = [
  "/dostavka",
  "/elektromontazh",
  "/faq",
  "/garantiya",
  "/kontakty",
  "/o-kompanii",
  "/oplata",
  "/privacy",
  "/terms",
  "/vozvrat",
  "/blog",
];

/** SEO landing pages targeting specific product-family keywords — same priority tier as category pages. */
const SEO_LANDING_PAGES = [
  "/kabeli-vvg-avvg",
  "/kabeli-sip",
  "/promyshlennye-kabeli",
  "/produkciya",
  "/kalkulyator-secheniya-kabelya",
  ...industrialCablePages.map(({ slug }) => `/promyshlennye-kabeli/${slug}`),
  ...DELIVERY_CITIES.map(({ slug }) => `/dostavka/${slug}`),
];

/**
 * Sitemap crawler traffic must not trigger two full catalog queries per request.
 * The cached data is invalidated immediately by existing product/category admin
 * writes via their cache tags, while the TTL provides a safe fallback.
 */
const loadCatalogRoutes = cached(
  async (): Promise<MetadataRoute.Sitemap> => {
    try {
      const [products, categories] = await Promise.all([
        productRepository.allSlugs(),
        categoryRepository.findMany(),
      ]);

      return [
        ...categories
          .filter((category) => !(category.slug in mergedCategorySlugs))
          .map((category) => ({
            url: `${siteConfig.url}/catalog?cat=${category.slug}`,
            lastModified: category.updatedAt,
            changeFrequency: "weekly" as const,
            priority: 0.6,
          })),
        ...products.map((product) => {
          const images = WRONG_PHOTO_SKUS.has(product.sku)
            ? []
            : productImageUrls(product.images.map((i) => i.url ?? ""));
          return {
            url: `${siteConfig.url}/catalog/${product.slug}`,
            lastModified: product.updatedAt,
            changeFrequency: "weekly" as const,
            priority: 0.7,
            ...(images.length ? { images } : {}),
          };
        }),
      ];
    } catch {
      // A temporarily unavailable database must not take robots' sitemap offline.
      return [];
    }
  },
  ["sitemap-catalog-routes-v1"],
  { tags: [CACHE_TAGS.products, CACHE_TAGS.categories] }
);

/** Product-family pages that have enough real products to exist right now. */
async function loadLandingRoutes(): Promise<MetadataRoute.Sitemap> {
  try {
    return (await landingService.live()).map(({ slug, updated }) => ({
      url: `${siteConfig.url}/produkciya/${slug}`,
      lastModified: new Date(updated ?? PRODUCT_LANDINGS_UPDATED),
      changeFrequency: "weekly" as const,
      priority: 0.75,
    }));
  } catch {
    return [];
  }
}

/**
 * Dynamic sitemap: static marketing pages + blog posts + every published
 * product and category. Dynamic rendering lets deployments build without a
 * database; catalog URLs themselves are cached in loadCatalogRoutes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/catalog`, changeFrequency: "daily", priority: 0.9 },
    ...STATIC_PAGES.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...SEO_LANDING_PAGES.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
  ];

  const blogRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${base}/blog/${article.slug}`,
    lastModified: new Date(article.updatedDate ?? article.date),
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  const [landingRoutes, catalogRoutes] = await Promise.all([
    loadLandingRoutes(),
    loadCatalogRoutes(),
  ]);
  // A family without enough items has no page in any language.
  const landingUrls = new Set(landingRoutes.map((route) => route.url));
  const livePaths = translatedPaths.filter(
    (path) => !path.startsWith("/produkciya/") || landingUrls.has(`${base}${path}`)
  );
  const translatedRoutes: MetadataRoute.Sitemap = (["kk", "en"] as const).flatMap((locale) => {
    const { updated, productPages } = translations[locale];
    const ownDates = new Map<string, string | undefined>(
      productPages.map((page) => [page.path, page.updated])
    );
    return livePaths.map((path) => ({
      url: `${base}${localePath(path, locale)}`,
      lastModified: new Date(ownDates.get(path) ?? updated),
      changeFrequency: "weekly" as const,
      priority: 0.65,
    }));
  });
  return [...staticRoutes, ...translatedRoutes, ...landingRoutes, ...blogRoutes, ...catalogRoutes];
}
