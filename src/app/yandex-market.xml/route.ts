import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";

import { siteConfig } from "@/config/site";
import { productRepository, categoryRepository } from "@/server/repositories";
import { productDescription, toCatalogDTO } from "@/server/mappers/product";
import { productImageUrls } from "@/lib/product-jsonld";
import { mergedCategorySlugs } from "@/config/category-merges";
import { brandLabel } from "@/lib/brand-label";
import { productSpecRows } from "@/lib/product-specs";
import { isStartingPrice } from "@/lib/starting-price";
import { escapeXml } from "@/lib/xml";
import { CACHE_TAGS } from "@/lib/cache-tags";

export const dynamic = "force-dynamic";

interface FeedCategory {
  id: number;
  slug: string;
  title: string;
}

interface FeedOffer {
  id: string;
  url: string;
  price: number;
  picture: string | null;
  name: string;
  vendor: string | null;
  available: boolean;
  description: string;
  params: { label: string; value: string }[];
}

const CACHE_OPTIONS = { tags: [CACHE_TAGS.products, CACHE_TAGS.categories], revalidate: 3600 };

/** Yandex cuts longer texts anyway; the cap also keeps each cache entry small. */
const MAX_DESCRIPTION = 900;

const loadFeedCategories = unstable_cache(
  async (): Promise<FeedCategory[]> =>
    (await categoryRepository.findMany())
      .filter((category) => !(category.slug in mergedCategorySlugs))
      .map((category, index) => ({ id: index + 1, slug: category.slug, title: category.title })),
  ["yandex-market-feed-categories-v2"],
  CACHE_OPTIONS
);

function shorten(text: string): string {
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/**
 * Offers are cached per category, not as one feed: with descriptions and
 * parameters the whole catalog no longer fits the 2 MB limit of a cache entry.
 */
const loadFeedOffers = unstable_cache(
  async (categorySlug: string): Promise<FeedOffer[]> => {
    const rows = await productRepository.findForFeed(categorySlug);
    return rows.flatMap((row) => {
      const product = toCatalogDTO(row);
      // Yandex Market requires a real price on every offer — items with no
      // public price (request-only / volume-priced items) aren't eligible for
      // the feed, same rule the product page itself uses to hide the price.
      if (product.price === null) return [];
      return [
        {
          id: product.sku,
          url: `${siteConfig.url}/catalog/${product.slug}`,
          price: product.price,
          // An example photo shows another product — never send it to the marketplace.
          picture:
            productImageUrls(product.image && !product.imageIsExample ? [product.image] : [])[0] ??
            null,
          name: product.title,
          vendor: brandLabel(product.manufacturer) || null,
          available: product.availability !== "out",
          description: shorten(productDescription(row).join(" ")),
          params: productSpecRows(row.values),
        },
      ];
    });
  },
  ["yandex-market-feed-offers-v2"],
  CACHE_OPTIONS
);

function formatFeedDate(date: Date): string {
  return date.toISOString().slice(0, 16).replace("T", " ");
}

/** YML (Yandex Market Language) product feed — https://yandex.ru/support/partnermarket/export/yml.html */
export async function GET() {
  const categories = await loadFeedCategories();
  const offers = (
    await Promise.all(
      categories.map(async ({ id, slug }) =>
        (await loadFeedOffers(slug)).map((offer) => ({ ...offer, categoryId: id }))
      )
    )
  ).flat();

  const categoriesXml = categories
    .map((c) => `    <category id="${c.id}">${escapeXml(c.title)}</category>`)
    .join("\n");

  const offersXml = offers
    .map((o) =>
      [
        `    <offer id="${escapeXml(o.id)}" available="${o.available}">`,
        `      <url>${escapeXml(o.url)}</url>`,
        `      <price${isStartingPrice(o.name) ? ' from="true"' : ""}>${o.price}</price>`,
        "      <currencyId>KZT</currencyId>",
        `      <categoryId>${o.categoryId}</categoryId>`,
        ...(o.picture ? [`      <picture>${escapeXml(o.picture)}</picture>`] : []),
        `      <name>${escapeXml(o.name)}</name>`,
        ...(o.vendor ? [`      <vendor>${escapeXml(o.vendor)}</vendor>`] : []),
        ...(o.description ? [`      <description>${escapeXml(o.description)}</description>`] : []),
        ...o.params.map(
          ({ label, value }) =>
            `      <param name="${escapeXml(label)}">${escapeXml(value)}</param>`
        ),
        "    </offer>",
      ].join("\n")
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<yml_catalog date="${formatFeedDate(new Date())}">
  <shop>
    <name>${escapeXml(siteConfig.name)}</name>
    <company>${escapeXml(siteConfig.requisites?.legalName ?? siteConfig.name)}</company>
    <url>${escapeXml(siteConfig.url)}</url>
    <currencies>
      <currency id="KZT" rate="1"/>
    </currencies>
    <categories>
${categoriesXml}
    </categories>
    <offers>
${offersXml}
    </offers>
  </shop>
</yml_catalog>
`;

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
