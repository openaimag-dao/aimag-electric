/**
 * Reference data for overhead-line poles and pin insulators, shared by the pages in every
 * language. Masses differ a little between manufacturers, so pages show them as approximate.
 * Sources: SV poles — series 3.407.1-143 / 3.407.1-136 and manufacturers' tables (Altyn Taga,
 * First Concrete, Zavod GBK); insulators — GOST 1232 data published by manufacturers.
 * A value on which the sources disagree is a dash, not a guess.
 */

/** Type, length m, mass kg, design bending moment tf·m. */
export const svPoleRows: string[][] = [
  ["СВ95-2", "9,5", "750", "2"],
  ["СВ95-3", "9,5", "900", "3"],
  ["СВ105-3,5", "10,5", "1180", "3,5"],
  ["СВ105-5", "10,5", "1180", "5"],
  ["СВ110-3,5", "11", "1125", "3,5"],
  ["СВ110-5", "11", "1125", "5"],
  ["СВ164-12", "16,4", "3550", "12"],
  ["СВ164-20", "16,4", "3550", "20"],
];

/** Type, minimum breaking load kN, creepage distance mm, mass kg. */
export const pinInsulatorRows: string[][] = [
  ["ТФ-20", "8", "—", "0,5"],
  ["ШФ-10Г", "12,5", "256", "1,9"],
  ["ШФ-20Г", "13", "400", "3,5"],
  ["ШФ-20Г1", "13", "—", "3,5"],
  ["ШС-10Е", "12,5", "300", "2"],
  ["ШС-10ЕД", "12,5", "340", "—"],
];
