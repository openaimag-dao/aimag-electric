/**
 * Core Web Vitals of real visits, kept as counters: how many visits of a day
 * fell into each range. No visitor, address or URL is stored. Pure.
 */

/** Google's limits: up to `good` is fast, above `poor` is slow. CLS is ×1000. */
export const VITALS = {
  LCP: {
    good: 2500,
    poor: 4000,
    steps: [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 8000, 12000],
  },
  INP: { good: 200, poor: 500, steps: [0, 50, 100, 150, 200, 300, 400, 500, 750, 1000, 2000] },
  CLS: { good: 100, poor: 250, steps: [0, 10, 25, 50, 75, 100, 150, 200, 250, 400, 1000] },
  TTFB: { good: 800, poor: 1800, steps: [0, 200, 400, 600, 800, 1200, 1800, 2500, 4000, 8000] },
} as const;

export type Vital = keyof typeof VITALS;
export const VITAL_NAMES = Object.keys(VITALS) as Vital[];

export const PAGE_GROUPS = {
  home: "Главная",
  catalog: "Каталог",
  product: "Карточка товара",
  landing: "Страницы продукции",
  article: "Статьи",
  order: "Корзина и заявка",
  other: "Остальные страницы",
} as const;
export type PageGroup = keyof typeof PAGE_GROUPS;

/** null = not a page for buyers, its speed is not counted. */
export function pageGroup(path: string): PageGroup | null {
  const [first = "", second] = path
    .replace(/^\/(kk|en)(?=\/|$)/, "")
    .split("/")
    .filter(Boolean);
  if (["admin", "account", "login", "register"].includes(first)) return null;
  if (first === "") return "home";
  if (first === "catalog") return second ? "product" : "catalog";
  if (["produkciya", "kabeli-sip", "kabeli-vvg-avvg", "promyshlennye-kabeli"].includes(first))
    return "landing";
  if (first === "blog") return "article";
  if (["cart", "quick-order", "kp"].includes(first)) return "order";
  return "other";
}

/** The lower edge of the range the value falls into; an edge belongs to the range below it. */
export function bucketOf(metric: Vital, value: number): number {
  const { steps } = VITALS[metric];
  const scaled = metric === "CLS" ? value * 1000 : value;
  return steps.findLast((step) => step < scaled) ?? 0;
}

export interface VitalCount {
  page: string;
  device: string;
  metric: string;
  bucket: number;
  count: number;
}

export interface VitalSummary {
  visits: number;
  /** Three visits of four are not slower than this; an estimate inside its range. */
  p75: number;
}

/** Google judges a site by the 75th percentile. null = nothing was counted. */
export function summarize(rows: VitalCount[], metric: Vital): VitalSummary | null {
  const steps: readonly number[] = VITALS[metric].steps;
  const counts = new Map<number, number>();
  for (const row of rows)
    if (row.metric === metric) counts.set(row.bucket, (counts.get(row.bucket) ?? 0) + row.count);
  const ranges = [...counts].sort(([a], [b]) => a - b);
  const visits = ranges.reduce((sum, [, n]) => sum + n, 0);
  if (visits === 0) return null;
  const wanted = visits * 0.75;
  let before = 0;
  for (const [from, n] of ranges) {
    if (before + n >= wanted) {
      // The last range has no upper edge: say its beginning.
      const to = steps.find((step) => step > from) ?? from;
      return { visits, p75: from + ((to - from) * (wanted - before)) / n };
    }
    before += n;
  }
  return null;
}
