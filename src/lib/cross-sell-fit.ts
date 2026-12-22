/**
 * Filters and orders "С этим покупают" candidates so they actually fit the
 * product on the page: a 3×2,5 mm² house cable should not suggest a 16 mm²
 * lug or a 10 kV surge arrester. Works only on the parameters the catalog
 * already has (voltage in кВ, cross-section in мм²); a candidate with an
 * unknown value is kept, because "unknown" is not "wrong".
 */

type Fittable = {
  slug: string;
  voltage: number | null;
  crossSection: number | null;
  availability: string;
  price: number | null;
  popularity: number;
};

/** Up to 1 кВ counts as low voltage, anything above as high voltage. */
const LOW_VOLTAGE_MAX_KV = 1;

/** A lug or clamp fits roughly the same section: at most 2× either way. */
const SECTION_RATIO_MAX = 2;

function voltageFits(product: Fittable, candidate: Fittable): boolean {
  if (candidate.voltage == null) return true;
  const productIsHigh = product.voltage != null && product.voltage > LOW_VOLTAGE_MAX_KV;
  const candidateIsHigh = candidate.voltage > LOW_VOLTAGE_MAX_KV;
  return productIsHigh === candidateIsHigh;
}

function sectionFits(product: Fittable, candidate: Fittable): boolean {
  if (!product.crossSection || !candidate.crossSection) return true;
  const ratio = candidate.crossSection / product.crossSection;
  return ratio <= SECTION_RATIO_MAX && ratio >= 1 / SECTION_RATIO_MAX;
}

export function fitsProduct(product: Fittable, candidate: Fittable): boolean {
  return (
    candidate.slug !== product.slug &&
    voltageFits(product, candidate) &&
    sectionFits(product, candidate)
  );
}

/** In stock first, then with a price, then the nearest section, then popularity. */
export function byCrossSellRank(product: Fittable) {
  const sectionDistance = (p: Fittable) =>
    product.crossSection && p.crossSection
      ? Math.abs(Math.log(p.crossSection / product.crossSection))
      : 1;
  return (a: Fittable, b: Fittable) =>
    Number(b.availability === "in_stock") - Number(a.availability === "in_stock") ||
    Number(b.price != null) - Number(a.price != null) ||
    sectionDistance(a) - sectionDistance(b) ||
    b.popularity - a.popularity;
}

export function pickFitting<T extends Fittable>(
  product: Fittable,
  candidates: T[],
  take: number
): T[] {
  return candidates
    .filter((c) => fitsProduct(product, c))
    .sort(byCrossSellRank(product))
    .slice(0, take);
}
