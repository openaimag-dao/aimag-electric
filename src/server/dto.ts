import type { Availability } from "@/types/catalog";
import type { ProductDocument, ProductReview, SpecGroup } from "@/types/product-detail";

/**
 * Domain DTOs returned by the service layer to the UI. They intentionally
 * mirror the shapes the existing components consume (CatalogProduct /
 * ProductDetail), so pages swap their data source without changing markup.
 */

export interface CategoryDTO {
  slug: string;
  title: string;
  description: string | null;
  spec: string | null;
  icon: string | null;
  image: string | null;
}

/** CategoryDTO + a real published-product count — the homepage category grid. */
export interface CategoryCardDTO extends CategoryDTO {
  productCount: number;
  /** Photo of the most popular product with a photo — a fallback for the section tile. */
  productPhoto?: string | null;
  /** Photo set for the category itself in the admin (Category.image), if any. */
  ownImage?: string | null;
}

export interface BrandDTO {
  slug: string;
  name: string;
  origin: string | null;
}

export interface CatalogProductDTO {
  id: string;
  slug: string;
  title: string;
  categorySlug: string;
  category: string;
  manufacturer: string;
  sku: string;
  price: number | null; // в тенге (из тиынов)
  unit: string;
  availability: Availability;
  /** True when total stock across warehouses is positive but low (see lib/availability.ts). */
  lowStock: boolean;
  material: string | null;
  cores: number | null;
  crossSection: number | null;
  voltage: number | null;
  /** Every attribute value by Attribute.key (includes material/cores/crossSection/voltage too) — drives dynamic facets. */
  attrs: Record<string, string | number>;
  createdAt: string;
  popularity: number;
  badge?: "Хит" | "Новинка" | "Со склада";
  image?: string | null;
  /** `image` is another product's photo of the same type ("Фото для примера") — this one has none of its own. */
  imageIsExample?: boolean;
}

export interface ProductDetailDTO extends CatalogProductDTO {
  description: string[];
  images: string[];
  specGroups: SpecGroup[];
  documents: ProductDocument[];
  reviews: ProductReview[];
  /** null when unknown — the UI then omits the row instead of "уточняется". */
  leadTime: string | null;
  warranty: string | null;
  packaging?: string;
  /** Lowest quantity threshold with a real, currently-valid WHOLESALE price — never the discounted amount itself (that's negotiated via КП, see lib/public-price.ts). */
  volumeDiscountMinQty: number | null;
  /** ISO date (YYYY-MM-DD) the current public price took effect — Offer.validFrom in product JSON-LD. */
  priceValidFrom: string | null;
}
