/**
 * Money helpers. Prices are stored in the DB as integer тиын (1 ₸ = 100 тиын)
 * for precision; the UI works in тенге. Centralizing conversion + formatting
 * here removes the scattered `* 100` / `/ 100` math and keeps rounding
 * consistent everywhere.
 */

const KZT = new Intl.NumberFormat("ru-RU");

/** Тенге → тиын (integer). */
export function tengeToTiyn(tenge: number): number {
  return Math.round(tenge * 100);
}

/** The largest amount an integer column holds: 21 474 836 ₸. */
export const MAX_STORED_TENGE = 21_474_836;

/**
 * A total for an integer column: whole тиын, or null when it does not fit.
 * Pages add up the lines themselves when there is no stored total.
 */
export function storedTotal(tiyn: number): number | null {
  const total = Math.round(tiyn);
  return total > 0 && total <= MAX_STORED_TENGE * 100 ? total : null;
}

/** Тиын → тенге (rounded to whole тенге). */
export function tiynToTenge(tiyn: number): number {
  return Math.round(tiyn / 100);
}

/** Format an integer тенге amount as "12 345 ₸". */
export function formatTenge(tenge: number): string {
  return `${KZT.format(tenge)} ₸`;
}

/** Format a тиын amount directly as "12 345 ₸". */
export function formatTiyn(tiyn: number): string {
  return formatTenge(tiynToTenge(tiyn));
}

/** The same without rounding: "1 159,99 ₸". For costs and price limits. */
export function formatTiynExact(tiyn: number): string {
  return `${KZT.format(tiyn / 100)} ₸`;
}

/** Format a тенге amount with a per-unit suffix: "12 345 ₸/м". */
export function formatTengePerUnit(tenge: number, unit: string): string {
  return `${formatTenge(tenge)}/${unit}`;
}
