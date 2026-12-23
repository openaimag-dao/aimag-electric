/**
 * Reference data for overhead-line conductors, shared by the pages in every language.
 * Sources: AS mass and resistance — GOST 839-80, appendix 1 (without grease);
 * AS current — PUE table 1.3.29, outdoors; SIP current — manufacturer catalogue
 * to GOST 31946-2012, at 25 °C and 90 °C core temperature.
 */

/** Size, mass kg/km, resistance Ω/km at 20 °C, current A. */
export const asWireRows: string[][] = [
  ["35/6,2", "148", "0,777", "175"],
  ["50/8", "195", "0,595", "210"],
  ["70/11", "276", "0,422", "265"],
  ["95/16", "385", "0,301", "330"],
  ["120/19", "471", "0,244", "390"],
  ["150/24", "599", "0,204", "450"],
  ["185/29", "728", "0,159", "510"],
  ["240/32", "921", "0,118", "605"],
  ["240/39", "952", "0,122", "610"],
];

/** Cross-section mm², current of SIP-2 and SIP-4, current of SIP-3 for 20 kV, A. */
export const sipCurrentRows: string[][] = [
  ["16", "100", "—"],
  ["25", "130", "—"],
  ["35", "160", "200"],
  ["50", "195", "245"],
  ["70", "240", "310"],
  ["95", "300", "370"],
  ["120", "340", "430"],
];

/** The same numbers with a decimal point, for English pages. */
export const withDecimalPoint = (rows: string[][]) =>
  rows.map((row) => row.map((cell) => cell.replace(",", ".")));
