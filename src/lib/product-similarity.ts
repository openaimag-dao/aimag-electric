import { CATEGORY_FILTERS, type FilterKey } from "@/config/category-filters";

/**
 * How far a candidate is from a product, by the parameters the catalog
 * filters this category by (type, current, poles, leakage current…; for
 * cable: material, cores, cross-section, voltage). 0 = same on every
 * parameter the product has. Used for "Похожие товары" and for in-stock
 * substitutes of an unavailable item, so a 63 А 30 мА RCD is followed by
 * other RCDs, not by a 3200 А air circuit breaker.
 */
export interface SimilaritySource {
  categorySlug: string;
  attrs?: Record<string, string | number>;
  material?: string | null;
  cores?: number | null;
  crossSection?: number | null;
  voltage?: number | null;
}

const FALLBACK_KEYS: FilterKey[] = ["material", "cores", "crossSection", "voltage"];
/** Not a product parameter, or shown as its own filter only. */
const SKIP = new Set<FilterKey>(["manufacturers"]);
/**
 * The type and the main rating decide; secondary parameters only order
 * what is left. A 16 А breaker is no substitute for a 63 А one.
 */
const PRIMARY = new Set<FilterKey>([
  "ratedCurrent",
  "crossSection",
  "power",
  "currentRatio",
  "busSize",
  "shrinkSize",
]);
const WEIGHT: Partial<Record<FilterKey, number>> = {
  catalogType: 3,
  cableMark: 2,
  cores: 2,
  ratedCurrent: 3,
  crossSection: 3,
  power: 3,
  currentRatio: 3,
};

function value(p: SimilaritySource, key: FilterKey): string | number | null {
  const direct =
    key === "material"
      ? p.material
      : key === "cores"
        ? p.cores
        : key === "crossSection"
          ? p.crossSection
          : key === "voltage"
            ? p.voltage
            : undefined;
  const v = direct ?? p.attrs?.[key];
  return v === undefined || v === null || v === "" ? null : v;
}

function asNumber(v: string | number): number | null {
  if (typeof v === "number") return v;
  const m = v
    .trim()
    .replace(",", ".")
    .match(/^\d+(?:\.\d+)?$/);
  return m ? Number(m[0]) : null;
}

/** 0 (same) … 1 (unrelated) for one parameter. */
function gap(a: string | number, b: string | number): number {
  const x = asNumber(a);
  const y = asNumber(b);
  if (x !== null && y !== null) {
    const top = Math.max(Math.abs(x), Math.abs(y));
    return top === 0 ? 0 : Math.min(1, Math.abs(x - y) / top);
  }
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase() ? 0 : 1;
}

export interface Similarity {
  /** Weighted mean gap over the product's own parameters, 0…1. */
  distance: number;
  /** False when the product has a type and the candidate's differs. */
  sameType: boolean;
  /** Largest gap on a main rating (current, cross-section, power…), 0…1. */
  primaryGap: number;
}

export function similarity(product: SimilaritySource, candidate: SimilaritySource): Similarity {
  const keys = (CATEGORY_FILTERS[product.categorySlug] ?? FALLBACK_KEYS).filter(
    (k) => !SKIP.has(k)
  );
  let sum = 0;
  let weights = 0;
  let sameType = true;
  let primaryGap = 0;
  for (const key of keys) {
    const own = value(product, key);
    if (own === null) continue;
    const other = value(candidate, key);
    const g = other === null ? 1 : gap(own, other);
    const w = WEIGHT[key] ?? 1;
    sum += g * w;
    weights += w;
    if (key === "catalogType" && g > 0) sameType = false;
    if (PRIMARY.has(key)) primaryGap = Math.max(primaryGap, g);
  }
  return { distance: weights === 0 ? 0 : sum / weights, sameType, primaryGap };
}

/** Nearest first, then the more popular. */
export function rankBySimilarity<T extends SimilaritySource & { popularity: number }>(
  product: SimilaritySource,
  pool: T[]
): (T & { similarity: Similarity })[] {
  return pool
    .map((p) => ({ ...p, similarity: similarity(product, p) }))
    .sort((a, b) => a.similarity.distance - b.similarity.distance || b.popularity - a.popularity);
}

/**
 * Close enough to offer as a substitute for an unavailable item: same type,
 * main rating within ~40 % (63 А → 40…100 А) and on average within ~35 %
 * on the other parameters. A distant item is
 * worse than none — the callout then stays hidden and the КП/фото request
 * remains the way forward.
 */
export function isSubstitute(s: Similarity): boolean {
  return s.sameType && s.primaryGap <= 0.4 && s.distance <= 0.35;
}
