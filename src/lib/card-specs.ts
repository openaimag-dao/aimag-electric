import { CATEGORY_FILTERS, type FilterKey } from "@/config/category-filters";

/**
 * The 2–3 parameters a buyer compares at a glance, shown as chips on product
 * cards — taken from the same per-category filter list the sidebar uses, so a
 * card shows exactly what the catalog lets you filter by ("16 А · 3P · C").
 */
const FORMAT: Partial<Record<FilterKey, (v: string | number) => string>> = {
  ratedCurrent: (v) => `${v} А`,
  poles: (v) => `${v}P`,
  curve: (v) => `хар-ка ${v}`,
  breakingCapacity: (v) => `${v} кА`,
  leakageCurrent: (v) => `${v} мА`,
  coilVoltage: (v) => `катушка ${v} В`,
  power: (v) => `${v} кВА`,
  voltage: (v) => `${String(v).replace(".", ",")} кВ`,
  crossSection: (v) => `${String(v).replace(".", ",")} мм²`,
  cores: (v) => `${v} жил.`,
  length: (v) => `${v} мм`,
  busSize: (v) => `${v} мм`,
  shrinkSize: (v) => `${v} мм`,
  currentRatio: (v) => `${v} А`,
  modules: (v) => `${v} мод.`,
};

/** Shown elsewhere on the card (type is in the title, brand has its own line). */
const SKIP = new Set<FilterKey>(["catalogType", "cableMark", "manufacturers", "execution"]);

export interface CardSpecSource {
  categorySlug: string;
  attrs?: Record<string, string | number>;
  material?: string | null;
  cores?: number | null;
  crossSection?: number | null;
  voltage?: number | null;
}

export function cardSpecs(p: CardSpecSource, max = 3): string[] {
  const attrs: Record<string, string | number | null | undefined> = {
    ...p.attrs,
    material: p.material ?? p.attrs?.material,
    cores: p.cores ?? p.attrs?.cores,
    crossSection: p.crossSection ?? p.attrs?.crossSection,
    voltage: p.voltage ?? p.attrs?.voltage,
  };
  const keys = CATEGORY_FILTERS[p.categorySlug] ?? ["material", "crossSection", "voltage"];
  const out: string[] = [];
  for (const key of keys) {
    if (SKIP.has(key)) continue;
    const v = attrs[key];
    if (v === null || v === undefined || v === "") continue;
    // Cable "3×2,5 мм²" reads as one value.
    if (key === "cores" && attrs.crossSection) {
      out.push(`${v}×${String(attrs.crossSection).replace(".", ",")} мм²`);
      continue;
    }
    if (key === "crossSection" && attrs.cores) continue;
    out.push(FORMAT[key]?.(v) ?? String(v));
    if (out.length >= max) break;
  }
  return out;
}
