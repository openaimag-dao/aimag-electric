import { describe, expect, it } from "vitest";

import { IMPORT_COLUMNS } from "@/config/import-columns";
import { buildTemplateWorkbook, parseSheet } from "./parse-sheet";

const buffer = (bytes: Uint8Array) => new Uint8Array(bytes).buffer as ArrayBuffer;
const utf8 = (s: string) => buffer(new TextEncoder().encode(s));

/** Windows-1251: Latin as is, А–я at 0xC0–0xFF. */
function cp1251(s: string) {
  return buffer(
    Uint8Array.from(s, (ch) => {
      const c = ch.charCodeAt(0);
      return c >= 0x410 && c <= 0x44f ? c - 0x410 + 0xc0 : c;
    })
  );
}

describe("parseSheet: кодировка CSV", () => {
  const csv = "Артикул;Цена\nКабель-1;1500\n";
  const expected = [{ sku: "Кабель-1", price: "1500" }];

  it.each([
    ["UTF-8 с BOM", utf8("\uFEFF" + csv)],
    ["UTF-8 без BOM", utf8(csv)],
    ["Windows-1251", cp1251(csv)],
  ])("%s", (_name, file) => {
    const parsed = parseSheet(file, IMPORT_COLUMNS.prices);
    expect(parsed.missingRequired).toEqual([]);
    expect(parsed.rows).toEqual(expected);
  });

  it("артикулы не превращаются в числа и даты", () => {
    const parsed = parseSheet(utf8("sku,price\n00123,10\n1-2,20\n"), IMPORT_COLUMNS.prices);
    expect(parsed.rows.map((r) => r.sku)).toEqual(["00123", "1-2"]);
  });

  it("xlsx читается как раньше", () => {
    const file = buildTemplateWorkbook("prices", ["Артикул", "Цена, ₸"], ["A-1", 420]);
    expect(parseSheet(file, IMPORT_COLUMNS.prices).rows).toEqual([{ sku: "A-1", price: "420" }]);
  });
});
