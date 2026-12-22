/**
 * Filters and orders "С этим покупают" candidates so they actually fit the
 * product on the page: a 3×2,5 mm² house cable should not suggest a 16 mm²
 * lug or a 10 kV surge arrester. Uses the catalog's parameters (voltage in
 * кВ, cross-section in мм²) and falls back to the item name for voltage,
 * because many items carry it only there.
 */

type Fittable = {
  slug: string;
  title?: string;
  categorySlug?: string;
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

/** Categories where a cross-section must be known to judge the fit (lugs, sleeves, clamps). */
const SECTION_SENSITIVE_CATEGORIES = new Set(["kabelnaya-armatura", "armatura-sip"]);

/** Voltage in кВ: the attribute if set, else read from the name ("ОПН напр. 10000В", "ВНР-10 кВ"). */
export function voltageOf(p: Fittable): number | null {
  if (p.voltage != null) return p.voltage;
  const title = p.title ?? "";
  const kv = title.match(/(\d+(?:[.,]\d+)?)\s*кв/i);
  if (kv) return Number(kv[1].replace(",", "."));
  const v = title.match(/(\d{3,6})\s*в(?![а-яё])/i);
  if (v) return Number(v[1]) / 1000;
  return null;
}

function voltageFits(product: Fittable, candidate: Fittable): boolean {
  const candidateVoltage = voltageOf(candidate);
  if (candidateVoltage == null) return true;
  const productVoltage = voltageOf(product);
  const productIsHigh = productVoltage != null && productVoltage > LOW_VOLTAGE_MAX_KV;
  const candidateIsHigh = candidateVoltage > LOW_VOLTAGE_MAX_KV;
  return productIsHigh === candidateIsHigh;
}

function sectionFits(product: Fittable, candidate: Fittable): boolean {
  if (!product.crossSection) return true;
  if (!candidate.crossSection)
    // A lug or sleeve of unknown size may be the wrong size, so it is left out.
    return !SECTION_SENSITIVE_CATEGORIES.has(candidate.categorySlug ?? "");
  const ratio = candidate.crossSection / product.crossSection;
  return ratio <= SECTION_RATIO_MAX && ratio >= 1 / SECTION_RATIO_MAX;
}

export function fitsProduct(product: Fittable, candidate: Fittable): boolean {
  return (
    candidate.slug !== product.slug &&
    // A zero price reads as "0 ₸" on the card, which looks broken.
    candidate.price !== 0 &&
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
