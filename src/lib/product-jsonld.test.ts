import { describe, expect, it } from "vitest";
import { buildProductJsonLd, productImageUrls } from "@/lib/product-jsonld";
import { siteConfig } from "@/config/site";
import type { ProductDetailDTO } from "@/server/dto";

const product: ProductDetailDTO = {
  id: "product-1",
  slug: "vvg-3x25",
  title: "ВВГ 3×2,5",
  categorySlug: "kabel-provod",
  category: "Кабель и провод",
  manufacturer: "Завод",
  sku: "VVG-325",
  price: 750,
  unit: "м",
  availability: "in_stock",
  lowStock: false,
  material: "медь",
  cores: 3,
  crossSection: 2.5,
  voltage: 0.66,
  attrs: {},
  createdAt: "2026-01-01",
  popularity: 0,
  description: ["Силовой кабель.", "Три медные жилы."],
  images: ["/products/vvg.jpg"],
  specGroups: [],
  documents: [],
  reviews: [],
  leadTime: "",
  warranty: "",
  volumeDiscountMinQty: null,
  priceValidFrom: "2026-01-15",
};

describe("product search markup", () => {
  it("marks a starting price as a lower bound", () => {
    const { productLd } = buildProductJsonLd(
      {
        ...product,
        title: "Стойка железобетонная вибрированная СВ110-5 для опор ВЛ",
        price: 84000,
      },
      null
    );
    expect(productLd?.offers).toMatchObject({ "@type": "AggregateOffer", lowPrice: 84000 });
    expect(productLd?.offers).not.toHaveProperty("price");
  });

  it("publishes the visible characteristics and names the shop as the seller", () => {
    const { productLd } = buildProductJsonLd(
      {
        ...product,
        specGroups: [{ title: "Основные", rows: [{ label: "Материал", value: "медь" }] }],
      },
      null
    );
    expect(productLd).toMatchObject({
      additionalProperty: [{ "@type": "PropertyValue", name: "Материал", value: "медь" }],
      offers: { seller: { "@id": `${siteConfig.url}/#organization` } },
    });
  });

  it("publishes the real image, public price, product URL and full description", () => {
    const { productLd } = buildProductJsonLd(product, null);
    expect(productLd!.image).toEqual([`${siteConfig.url}/products/vvg.jpg`]);
    expect(productLd!.offers).toMatchObject({
      price: 750,
      priceCurrency: "KZT",
      url: `${siteConfig.url}/catalog/vvg-3x25`,
    });
    expect(productLd!.description).toBe("Силовой кабель. Три медные жилы.");
    expect(productLd).not.toHaveProperty("aggregateRating");
  });

  it("publishes Offer.validFrom from the current price row", () => {
    const { productLd } = buildProductJsonLd(product, null);
    expect(productLd!.offers).toMatchObject({ validFrom: "2026-01-15" });
  });

  it("gives a priced Offer a future priceValidUntil date", () => {
    const { productLd } = buildProductJsonLd(product, null);
    const priceValidUntil = (productLd!.offers as { priceValidUntil: string }).priceValidUntil;
    expect(priceValidUntil).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Date(priceValidUntil).getTime()).toBeGreaterThan(Date.now());
  });

  it.each([null, NaN, Infinity, -1])(
    "omits Product markup for unpriced, unrated price %s",
    (price) => {
      const { productLd, breadcrumbLd } = buildProductJsonLd({ ...product, price }, null);
      expect(productLd).toBeNull();
      expect(breadcrumbLd.itemListElement).toHaveLength(4);
    }
  );

  it("keeps Product markup without an Offer for an unpriced item with reviews", () => {
    const reviewed = {
      ...product,
      price: null,
      reviews: [{ rating: 5 }] as unknown as ProductDetailDTO["reviews"],
    };
    const { productLd } = buildProductJsonLd(reviewed, 5);
    expect(productLd).not.toBeNull();
    expect(productLd).not.toHaveProperty("offers");
    expect(productLd).toHaveProperty("aggregateRating");
  });

  it("does not advertise a placeholder brand or image", () => {
    const { productLd } = buildProductJsonLd(
      { ...product, manufacturer: "Без бренда", images: [] },
      null
    );
    expect(productLd).not.toBeNull();
    expect(productLd).not.toHaveProperty("brand");
    expect(productLd).not.toHaveProperty("image");
  });

  it("uses fetchable image URLs only", () => {
    expect(
      productImageUrls([
        "",
        "javascript:alert(1)",
        "data:image/png;base64,a",
        "https://cdn.example.com/photo.jpg",
      ])
    ).toEqual(["https://cdn.example.com/photo.jpg"]);
  });
});
