import type { ProductBadge } from "@prisma/client";

import { productPhotoOverrides } from "@/config/product-photo-overrides";
import { normalizeProductTitle } from "@/lib/product-title";
import { publicPriceRow, publicPriceTiyn, type PublicPriceRow } from "@/lib/public-price";
import { tiynToTenge } from "@/lib/money";
import { productSpecRows } from "@/lib/product-specs";
import { productSummary } from "@/lib/product-summary";
import { hasDoubtfulSpecs, productNote } from "@/config/product-notes";
import { NO_BRAND } from "@/config/category-filters";
import { deriveAvailabilityFromStock, isLowStock } from "@/lib/availability";
import {
  isLegacySeedDescription,
  isLegacySeedDocument,
  isLegacySeedLeadTime,
  isLegacySeedPackaging,
  isLegacySeedReview,
} from "@/lib/legacy-seed-content";

import type { CatalogProductDTO, ProductDetailDTO } from "@/server/dto";
import type { Availability } from "@/types/catalog";
import type { ProductDocument, ProductReview, SpecGroup } from "@/types/product-detail";
import type { ProductWithRelations } from "@/server/repositories/types";
import { WRONG_PHOTO_EXAMPLES, WRONG_PHOTO_SKUS } from "@/config/wrong-product-photos";

const badgeLabels: Record<ProductBadge, "Хит" | "Новинка" | "Со склада"> = {
  HIT: "Хит",
  NEW: "Новинка",
  IN_STOCK: "Со склада",
};

const docKindMap: Record<string, ProductDocument["kind"]> = {
  CERTIFICATE: "certificate",
  DATASHEET: "datasheet",
  MANUAL: "manual",
  DRAWING: "drawing",
};

/**
 * Minimal product shape toCatalogDTO needs. `ProductWithRelations` (full
 * detail include) and `ProductForListing` (lean listing select) both
 * structurally satisfy this, so one mapper serves both call sites.
 */
interface ProductForCatalog {
  id: string;
  slug: string;
  title: string;
  sku: string;
  unit: string;
  createdAt: Date;
  popularity: number;
  badge: ProductBadge | null;
  category: { slug: string; title: string };
  brand: { name: string };
  images: { url: string | null }[];
  prices: PublicPriceRow[];
  stock: { quantity: number; restockAt: Date | null }[];
  values: {
    valueString: string | null;
    valueNumber: number | null;
    valueBool: boolean | null;
    attribute: { key: string };
  }[];
}

/** Read a typed attribute value by attribute key. */
/** Build a key→typed-value map from a product's attribute values (one pass). */
function attrMap(p: ProductForCatalog): Map<string, string | number | boolean> {
  const map = new Map<string, string | number | boolean>();
  for (const v of p.values) {
    const value =
      v.valueNumber !== null ? v.valueNumber : v.valueBool !== null ? v.valueBool : v.valueString;
    if (value !== null && value !== undefined) map.set(v.attribute.key, value);
  }
  return map;
}

/** Availability is derived from live stock across warehouses. */
function deriveAvailability(p: ProductForCatalog): Availability {
  return deriveAvailabilityFromStock(p.stock);
}

/** Public reference price only includes offers eligible for one unit. */
function derivePrice(p: ProductForCatalog): number | null {
  const amount = publicPriceTiyn(p.prices);
  return amount === null ? null : tiynToTenge(amount);
}

/** Lowest quantity with a real, currently-valid WHOLESALE price — the amount itself stays off the public page; see public-price.ts. */
function deriveVolumeDiscountMinQty(p: ProductForCatalog): number | null {
  const now = Date.now();
  const tiers = p.prices.filter(
    (price) =>
      price.kind === "WHOLESALE" &&
      price.amount !== null &&
      price.minQty > 1 &&
      price.validFrom.getTime() <= now &&
      (price.validTo === null || price.validTo.getTime() >= now)
  );
  return tiers.length ? Math.min(...tiers.map((price) => price.minQty)) : null;
}

/** Ordered, non-empty image URLs for a product; a verified repo photo when the DB has none. */
function productImages(p: ProductForCatalog): string[] {
  if (WRONG_PHOTO_SKUS.has(p.sku)) return [];
  const own = p.images.map((i) => i.url).filter((u): u is string => Boolean(u));
  return own.length > 0 ? own : (productPhotoOverrides[p.sku] ?? []);
}

/** The card/hero image: the product's own photo, or a vetted example for a known wrong one. */
function cardImage(p: ProductForCatalog): { image: string | null; imageIsExample?: boolean } {
  const own = productImages(p)[0];
  if (own) return { image: own };
  const example = WRONG_PHOTO_EXAMPLES[p.sku];
  return example ? { image: example, imageIsExample: true } : { image: null };
}

/** Every attribute value, stringified — feeds the catalog's dynamic facets (see buildFacets). */
function attrBag(attrs: Map<string, string | number | boolean>): Record<string, string | number> {
  const bag: Record<string, string | number> = {};
  for (const [key, value] of attrs) {
    bag[key] = typeof value === "boolean" ? (value ? "Да" : "Нет") : value;
  }
  return bag;
}

export function toCatalogDTO(p: ProductForCatalog): CatalogProductDTO {
  const attrs = attrMap(p);
  return {
    id: p.id,
    slug: p.slug,
    title: normalizeProductTitle(p.title),
    categorySlug: p.category.slug,
    category: p.category.title,
    manufacturer: p.brand.name,
    sku: p.sku,
    price: derivePrice(p),
    unit: p.unit,
    availability: deriveAvailability(p),
    lowStock: isLowStock(p.stock),
    material: (attrs.get("material") as string) ?? null,
    cores: (attrs.get("cores") as number) ?? null,
    crossSection: (attrs.get("crossSection") as number) ?? null,
    voltage: (attrs.get("voltage") as number) ?? null,
    attrs: attrBag(attrs),
    createdAt: p.createdAt.toISOString().slice(0, 10),
    popularity: p.popularity,
    badge: p.badge ? badgeLabels[p.badge] : undefined,
    ...cardImage(p),
  };
}

function buildSpecGroups(p: ProductWithRelations): SpecGroup[] {
  const main = [
    // "Без бренда" tells a buyer nothing, so the row is left out.
    ...(p.brand.name === NO_BRAND ? [] : [{ label: "Производитель", value: p.brand.name }]),
    { label: "Артикул", value: p.sku },
    { label: "Категория", value: p.category.title },
  ];
  const parameters = productSpecRows(p.values);

  const operational = [{ label: "Единица измерения", value: p.unit }];
  if (p.warranty && p.warranty !== "12 месяцев")
    operational.push({ label: "Гарантия", value: p.warranty });

  const groups: SpecGroup[] = [{ title: "Основные параметры", rows: main }];
  if (parameters.length) groups.push({ title: "Параметры товара", rows: parameters });
  groups.push({ title: "Эксплуатация и стандарты", rows: operational });
  return groups;
}

function mapDocuments(p: ProductWithRelations): ProductDocument[] {
  return p.documents
    .filter((d) => !isLegacySeedDocument(d.url, p.sku))
    .map((d) => ({
      title: d.title,
      kind: docKindMap[d.kind] ?? "datasheet",
      href: d.url,
      size: d.size ?? "",
    }));
}

function mapReviews(p: ProductWithRelations): ProductReview[] {
  return p.reviews
    .filter((r) => !isLegacySeedReview(r))
    .map((r) => ({
      author: r.author,
      company: r.company ?? undefined,
      rating: r.rating,
      date: r.createdAt.toISOString().slice(0, 10),
      text: r.text,
    }));
}

type ProductForDescription = Pick<ProductWithRelations, "title" | "sku" | "description"> & {
  brand: { name: string };
  category: { slug: string };
  values: Parameters<typeof productSpecRows>[0];
};

/** Real text from the database, or a summary of known facts when there is none. */
export function productDescription(p: ProductForDescription): string[] {
  const written = isLegacySeedDescription(p.description, p.title, p.brand.name, p.sku)
    ? []
    : (p.description ?? "")
        .split("\n\n")
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
  if (written.length) return written;
  const title = normalizeProductTitle(p.title);
  return productSummary({
    title,
    note: productNote(title, p.category.slug),
    specs: hasDoubtfulSpecs(title, p.category.slug) ? [] : productSpecRows(p.values),
  });
}

export function toDetailDTO(p: ProductWithRelations): ProductDetailDTO {
  const base = toCatalogDTO(p);
  const images = productImages(p);
  return {
    ...base,
    description: productDescription(p),
    images,
    specGroups: buildSpecGroups(p),
    documents: mapDocuments(p),
    reviews: mapReviews(p),
    leadTime: p.leadTime && !isLegacySeedLeadTime(p.leadTime) ? p.leadTime : null,
    warranty: p.warranty && p.warranty !== "12 месяцев" ? p.warranty : null,
    packaging: p.packaging && !isLegacySeedPackaging(p.packaging, p.unit) ? p.packaging : undefined,
    volumeDiscountMinQty: deriveVolumeDiscountMinQty(p),
    priceValidFrom: publicPriceRow(p.prices)?.validFrom.toISOString().slice(0, 10) ?? null,
  };
}
