/**
 * Filters and orders "С этим покупают" candidates so they actually fit the
 * product on the page: a 3×2,5 mm² house cable should not suggest a 16 mm²
 * lug or a 10 kV surge arrester. Uses the catalog's parameters (voltage in
 * кВ, cross-section in мм²) and falls back to the item name for voltage,
 * because many items carry it only there. Aluminium wire must not get copper
 * lugs and vice versa (the joint corrodes); lugs carry the metal only in the
 * name.
 */

type Fittable = {
  slug: string;
  title?: string;
  categorySlug?: string;
  voltage: number | null;
  crossSection: number | null;
  material?: string | null;
  /** Catalog parameters; `ratedCurrent` (А) matters here. */
  attrs?: Record<string, string | number>;
  availability: string;
  price: number | null;
  popularity: number;
};

/** Up to 1 кВ counts as low voltage, anything above as high voltage. */
const LOW_VOLTAGE_MAX_KV = 1;

/** A lug or clamp fits roughly the same section: at most 2× either way. */
const SECTION_RATIO_MAX = 2;

/** Categories where a cross-section must be known to judge the fit (lugs, sleeves). */
const SECTION_SENSITIVE_CATEGORIES = new Set(["kabelnaya-armatura"]);

/** Lugs and sleeves: the metal is only in the name. */
const FITTING_CATEGORIES = new Set(["kabelnaya-armatura", "armatura-sip"]);

// "Наконечник медный", ТМ/ТМЛ, SC/SCA, "Гильзы М-50", "Е-Cu" — but not "м/а-185" (bimetal).
const COPPER_FITTING =
  /медн|(?<![а-яёa-z])(?:тмл?|мл|sca?|cu)(?![а-яёa-z/])|(?<![а-яёa-z])м(?=[-\s]?\d)/i;
// "Наконечник алюминиевый", ТА/ГА, "Гильза А-120" — but not ТАМ (bimetal).
const ALUMINIUM_FITTING = /алюмин|(?<![а-яёa-z/])(?:та|га|а)(?=[-\s]?\d)/i;

type Metal = "cu" | "al";

/** Copper, aluminium, or null for bimetal, steel and unknown. */
export function metalOf(p: Fittable): Metal | null {
  const material = (p.material ?? "").toLowerCase();
  // Сталеалюминий (АС) is aluminium on the outside too.
  if (material.includes("алюмин")) return "al";
  if (material.startsWith("мед")) return "cu";
  if (!FITTING_CATEGORIES.has(p.categorySlug ?? "")) return null;
  const title = p.title ?? "";
  const cu = COPPER_FITTING.test(title);
  const al = ALUMINIUM_FITTING.test(title);
  return cu === al ? null : cu ? "cu" : "al";
}

function metalFits(product: Fittable, candidate: Fittable): boolean {
  const a = metalOf(product);
  const b = metalOf(candidate);
  return !a || !b || a === b;
}

/**
 * Section range a SIP fitting names: "P 645 (16-150/6-35)" → main line
 * 16–150, "CE 25-150", "MJPT 50", "CPTAU 70", "MJPB 16-25". Anchor and
 * suspension clamps name a load ("PA 1500"), not a section → null.
 */
export function sipSectionRange(title: string): [number, number] | null {
  const range = title.match(/(?<![\d.,])(\d{1,3})-(\d{2,3})(?![\d.,])/);
  if (range) return [Number(range[1]), Number(range[2])];
  const size = title.match(/(?:MJP[TB]|CPTAU)\s*(\d+(?:[.,]\d+)?)/i);
  if (size) {
    const n = Number(size[1].replace(",", "."));
    return [n, n];
  }
  return null;
}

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
  if (candidate.categorySlug === "armatura-sip" && !candidate.crossSection) {
    const range = sipSectionRange(candidate.title ?? "");
    return !range || (product.crossSection >= range[0] && product.crossSection <= range[1]);
  }
  if (!candidate.crossSection)
    // A lug or sleeve of unknown size may be the wrong size, so it is left out.
    return !SECTION_SENSITIVE_CATEGORIES.has(candidate.categorySlug ?? "");
  const ratio = candidate.crossSection / product.crossSection;
  return ratio <= SECTION_RATIO_MAX && ratio >= 1 / SECTION_RATIO_MAX;
}

/** A breaker or contactor of roughly the same current: at most 4× either way. */
const CURRENT_RATIO_MAX = 4;

function positive(raw: string | undefined): number | null {
  const n = raw ? Number(raw.replace(",", ".")) : NaN;
  return n > 0 ? n : null;
}

/**
 * Rated current in А: the catalog parameter ("16", "16 А", 16), else read
 * from the name — "… 40А", "16 A", or a contactor code whose first digits are
 * the current (CJX2-0910 = 9 А, LC1D25 = 25 А). Null when unknown.
 */
export function currentOf(p: Fittable): number | null {
  const v = p.attrs?.ratedCurrent;
  if (typeof v === "number") return v > 0 ? v : null;
  if (typeof v === "string") {
    const n = positive(v.match(/\d+(?:[.,]\d+)?/)?.[0]);
    if (n) return n;
  }
  const title = p.title ?? "";
  const amps = title.match(/(?<![\d.,])(\d+(?:[.,]\d+)?)\s*[АA](?![а-яёa-z])/i);
  if (amps) return positive(amps[1]);
  const code = title.match(/\b(?:cjx2|lc1d)-?(\d{2,3})(?=\d{2}\b|\b)/i);
  return positive(code?.[1]);
}

/** Next to a 9 А contactor, not a 3200 А air breaker. Unknown currents are kept. */
function currentFits(product: Fittable, candidate: Fittable): boolean {
  const a = currentOf(product);
  const b = currentOf(candidate);
  if (a === null || b === null) return true;
  const ratio = b / a;
  return ratio <= CURRENT_RATIO_MAX && ratio >= 1 / CURRENT_RATIO_MAX;
}

export function fitsProduct(product: Fittable, candidate: Fittable): boolean {
  return (
    candidate.slug !== product.slug &&
    // A zero price reads as "0 ₸" on the card, which looks broken.
    candidate.price !== 0 &&
    voltageFits(product, candidate) &&
    metalFits(product, candidate) &&
    sectionFits(product, candidate) &&
    currentFits(product, candidate)
  );
}

/** In stock first, then with a price, then the nearest section and current, then popularity. */
export function byCrossSellRank(product: Fittable) {
  const sectionDistance = (p: Fittable) =>
    product.crossSection && p.crossSection
      ? Math.abs(Math.log(p.crossSection / product.crossSection))
      : 1;
  const productCurrent = currentOf(product);
  const currentDistance = (p: Fittable) => {
    const c = currentOf(p);
    return productCurrent && c ? Math.abs(Math.log(c / productCurrent)) : 2;
  };
  return (a: Fittable, b: Fittable) =>
    Number(b.availability === "in_stock") - Number(a.availability === "in_stock") ||
    Number(b.price != null) - Number(a.price != null) ||
    sectionDistance(a) - sectionDistance(b) ||
    currentDistance(a) - currentDistance(b) ||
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
