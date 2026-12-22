/**
 * Which filters each catalog category shows, in display order. Keys are
 * attribute keys (Attribute.key; "manufacturers" = brand). Category, price
 * and «в наличии» are always shown. A filter whose values are all empty for
 * the current selection is hidden automatically.
 *
 * Values for catalogType / ratedCurrent / poles / curve / … are filled by
 * scripts/enrich-catalog.ts (or Админка → Товары → «Пересчитать типы»).
 */
export type FilterKey =
  | "catalogType"
  | "manufacturers"
  | "material"
  | "cores"
  | "crossSection"
  | "voltage"
  | "cableMark"
  | "execution"
  | "ratedCurrent"
  | "poles"
  | "curve"
  | "breakingCapacity"
  | "leakageCurrent"
  | "coilVoltage"
  | "power"
  | "thread"
  | "length"
  | "busSize"
  | "shrinkSize"
  | "currentRatio"
  | "modules"
  | "ipRating";

export const CATEGORY_FILTERS: Record<string, FilterKey[]> = {
  "kabel-provod": [
    "catalogType",
    "cableMark",
    "material",
    "cores",
    "crossSection",
    "voltage",
    "execution",
    "manufacturers",
  ],
  avtomaty: [
    "catalogType",
    "ratedCurrent",
    "poles",
    "curve",
    "breakingCapacity",
    "leakageCurrent",
    "manufacturers",
  ],
  kommutatsiya: ["catalogType", "ratedCurrent", "coilVoltage", "poles", "manufacturers"],
  "izolyatory-armatura": ["catalogType", "voltage", "material", "manufacturers"],
  transformatory: ["catalogType", "power", "currentRatio", "voltage", "manufacturers"],
  "kabelnaya-armatura": ["catalogType", "crossSection", "shrinkSize", "voltage", "manufacturers"],
  krepezh: ["catalogType", "thread", "length", "manufacturers"],
  "shiny-metall": ["catalogType", "material", "busSize", "manufacturers"],
  zashchita: ["catalogType", "ratedCurrent", "voltage", "manufacturers"],
  kip: ["catalogType", "currentRatio", "manufacturers"],
  "shchity-korpusa": ["catalogType", "modules", "ipRating", "manufacturers"],
};

/** Any other single category: its type reference book + brand. */
export const CATEGORY_DEFAULT_FILTERS: FilterKey[] = ["catalogType", "manufacturers"];

/** No category chosen (and results spread over several): only cross-category filters. */
export const NO_CATEGORY_FILTERS: FilterKey[] = ["manufacturers"];

/**
 * Without an explicit category, a search whose results mostly (≥ this share)
 * fall into one category gets that category's filters — "ввг" shows сечение
 * and жилы without the user picking «Кабель и провод» first.
 */
export const DOMINANT_CATEGORY_SHARE = 0.75;

/** Large but secondary sections of an electrical store: listed after the electrical ones. */
const SECONDARY_CATEGORIES = new Set(["instrument", "krepezh", "szi-gsm", "prochee"]);

export const isSecondaryCategory = (slug: string) => SECONDARY_CATEGORIES.has(slug);

export const NO_BRAND = "Без бренда";
