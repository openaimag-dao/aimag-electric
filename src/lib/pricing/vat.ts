/**
 * VAT with effective dates. An administrator can add later rates in
 * /admin/margin; until then these apply.
 *
 * 12% until the end of 2025, 16% from 1 January 2026 (Tax Code of Kazakhstan of
 * 18 July 2025 No. 214-VIII): Ministry of National Economy,
 * https://www.gov.kz/memleket/entities/economy/press/news/details/986908
 */
export interface VatRule {
  effectiveFrom: Date;
  percent: number;
  /** Whether we are a VAT payer: if not, we neither charge nor reclaim it. */
  weArePayer: boolean;
}

export const DEFAULT_VAT_RULES: readonly VatRule[] = [
  { effectiveFrom: new Date("2009-01-01T00:00:00Z"), percent: 12, weArePayer: true },
  { effectiveFrom: new Date("2026-01-01T00:00:00Z"), percent: 16, weArePayer: true },
];

/** Tax dates turn at midnight in Kazakhstan (UTC+5), not at midnight UTC. */
const KZ_OFFSET_MS = 5 * 60 * 60_000;

/** Saved rules added to the defaults; on the same date the saved one counts. */
export function mergeVatRules(saved: VatRule[]): VatRule[] {
  const byDate = new Map(
    [...DEFAULT_VAT_RULES, ...saved].map((r) => [r.effectiveFrom.getTime(), r])
  );
  return [...byDate.values()].sort((a, b) => +a.effectiveFrom - +b.effectiveFrom);
}

export function vatOn(rules: readonly VatRule[], date: Date): VatRule {
  const local = date.getTime() + KZ_OFFSET_MS;
  return rules.filter((r) => r.effectiveFrom.getTime() <= local).at(-1) ?? rules[0];
}
