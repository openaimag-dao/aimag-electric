import { isStartingPrice } from "@/lib/starting-price";
import { titleWithKind } from "@/lib/product-kind";
import { siteConfig } from "@/config/site";
import { ORGANIZATION_ID } from "@/lib/org-jsonld";
import type { ProductDetailDTO } from "@/server/dto";

/** Only real, fetchable product images — shared by JSON-LD and social previews. */
export function productImageUrls(images: string[]): string[] {
  return images.flatMap((image) => {
    if (!image.trim()) return [];
    try {
      const url = new URL(image, `${siteConfig.url}/`);
      return url.protocol === "https:" || url.protocol === "http:" ? [url.href] : [];
    } catch {
      return [];
    }
  });
}

/** Units of goods cut for the order, which cannot be returned. */
const SOLD_BY_LENGTH = new Set(["м", "м.", "метр", "пог.м", "км"]);

/** ISO date ~90 days out — see the priceValidUntil comment below for why. */
function priceValidUntilDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  return d.toISOString().slice(0, 10);
}

/**
 * Builds Product + BreadcrumbList JSON-LD for a product page. Pure function,
 * kept out of the page component for readability and reuse.
 */
export function buildProductJsonLd(product: ProductDetailDTO, avgRating: number | null) {
  const url = `${siteConfig.url}/catalog/${product.slug}`;
  const images = productImageUrls(product.images);
  const hasPrice = product.price !== null && Number.isFinite(product.price) && product.price > 0;
  const brand = product.manufacturer.trim();
  const availability =
    product.availability === "in_stock"
      ? "https://schema.org/InStock"
      : product.availability === "on_order"
        ? "https://schema.org/PreOrder"
        : "https://schema.org/OutOfStock";

  const hasRating = avgRating !== null && Number.isFinite(avgRating) && product.reviews.length > 0;

  // The same characteristics the page shows, so search and assistants can match
  // «кабель 5×6 медный» to the exact item.
  const properties = product.specGroups
    .flatMap((group) => group.rows)
    .map((row) => ({ "@type": "PropertyValue", name: row.label, value: row.value }));

  // Google's product snippets require one of offers / review / aggregateRating.
  // A request-only item with no reviews has none of them, so a Product block
  // would only produce a Search Console error ("Укажите offers, review или
  // aggregateRating") — skip it and keep just the breadcrumbs.
  const productLd =
    !hasPrice && !hasRating
      ? null
      : {
          "@context": "https://schema.org",
          "@type": "Product",
          "@id": `${url}#product`,
          url,
          name: titleWithKind(product.title, product.categorySlug),
          sku: product.sku,
          category: product.category,
          ...(brand && brand.toLocaleLowerCase() !== "без бренда"
            ? { brand: { "@type": "Brand", name: brand } }
            : {}),
          description: product.description.join(" ") || undefined,
          ...(images.length ? { image: images } : {}),
          ...(properties.length ? { additionalProperty: properties } : {}),
          // A request-only item has no public price; emitting an incomplete Offer
          // makes the markup invalid and must never be replaced with a zero price.
          ...(hasPrice
            ? {
                offers: {
                  // «от 70 000 ₸» is a lower bound, not an exact offer.
                  ...(isStartingPrice(product.title)
                    ? { "@type": "AggregateOffer", lowPrice: product.price, offerCount: 1 }
                    : { "@type": "Offer", price: product.price }),
                  url,
                  priceCurrency: "KZT",
                  // Catalog prices here have no fixed expiry (unlike the staff-only
                  // WHOLESALE tiers, which do carry a validTo) — Google still wants
                  // a bound rather than no field at all, so this is a soft
                  // "confirmed as current for the next 90 days" commitment, same
                  // spirit as the "цена уточняется при оформлении" disclaimers
                  // already shown elsewhere on the site.
                  // Google Merchant listings flag a missing validFrom; use the date the
                  // current price row took effect (falls back to today if unknown).
                  validFrom: product.priceValidFrom ?? new Date().toISOString().slice(0, 10),
                  priceValidUntil: priceValidUntilDate(),
                  // Catalog prices are entered and shown with VAT (НДС 16%).
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    [isStartingPrice(product.title) ? "minPrice" : "price"]: product.price,
                    priceCurrency: "KZT",
                    valueAddedTaxIncluded: true,
                  },
                  availability,
                  areaServed: { "@type": "Country", name: "Казахстан" },
                  // As on /vozvrat: 14 days, except cable cut to length.
                  ...(SOLD_BY_LENGTH.has(product.unit.trim().toLowerCase())
                    ? {}
                    : {
                        hasMerchantReturnPolicy: {
                          "@type": "MerchantReturnPolicy",
                          applicableCountry: "KZ",
                          returnPolicyCategory:
                            "https://schema.org/MerchantReturnFiniteReturnWindow",
                          merchantReturnDays: 14,
                          merchantReturnLink: `${siteConfig.url}/vozvrat`,
                        },
                      }),
                  seller: {
                    "@type": "Organization",
                    "@id": ORGANIZATION_ID,
                    name: siteConfig.name,
                    url: siteConfig.url,
                  },
                },
              }
            : {}),
          ...(hasRating
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: avgRating,
                  reviewCount: product.reviews.length,
                },
              }
            : {}),
        };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: siteConfig.url },
      { "@type": "ListItem", position: 2, name: "Каталог", item: `${siteConfig.url}/catalog` },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category,
        item: `${siteConfig.url}/catalog?cat=${product.categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.title,
        item: url,
      },
    ],
  };

  return { productLd, breadcrumbLd };
}

/** Average review rating rounded to 1 decimal, or null if no reviews. */
export function averageRating(reviews: { rating: number }[]): number | null {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((s, r) => s + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}
