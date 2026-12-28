import * as XLSX from "xlsx";

import type { ColumnSpec } from "@/types/import";

/** Normalize a header for alias matching: lowercase, strip spaces/punctuation. */
function normalizeHeader(h: string): string {
  return String(h)
    .toLowerCase()
    .replace(/[\s._\-/]+/g, "")
    .trim();
}

export interface ParsedSheet {
  /** Canonical-key rows: { sku, title, ... }. */
  rows: Record<string, string>[];
  /** Original headers detected in the file. */
  sourceColumns: string[];
  /** Canonical columns that were successfully mapped. */
  mappedColumns: string[];
  /** Required columns that could not be found. */
  missingRequired: string[];
}

function buildAliasIndex(specs: ColumnSpec[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const spec of specs) {
    index.set(normalizeHeader(spec.key), spec.key);
    index.set(normalizeHeader(spec.label), spec.key);
    for (const alias of spec.aliases) {
      index.set(normalizeHeader(alias), spec.key);
    }
  }
  return index;
}

const ATTR_HEADER_RE = /^attr:(.+)$/i;

/**
 * Products import only: a column named e.g. "attr:crossSection" bulk-sets
 * that attribute's value per row. Not part of the fixed IMPORT_COLUMNS
 * schema since the set of attributes is admin-managed and open-ended (see
 * /admin/attributes) — the key after "attr:" is passed through verbatim
 * (case preserved) and resolved against real Attribute.key values when the
 * import is applied.
 */
function attrColumnKey(header: string): string | null {
  const m = header.trim().match(ATTR_HEADER_RE);
  return m ? `attr:${m[1].trim()}` : null;
}

/** .xlsx is a ZIP archive, .xls an OLE container; anything else is text. */
function isExcelFile(bytes: Uint8Array): boolean {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  return starts(0x50, 0x4b) || starts(0xd0, 0xcf, 0x11, 0xe0);
}

/**
 * CSV has no declared encoding: exports come in UTF-8 (with or without a BOM)
 * or Windows-1251. Text that isn't valid UTF-8 is read as Windows-1251.
 */
function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1251").decode(bytes);
  }
}

function readWorkbook(buffer: ArrayBuffer): XLSX.WorkBook {
  const bytes = new Uint8Array(buffer);
  if (isExcelFile(bytes)) return XLSX.read(buffer, { type: "array" });
  // raw: keep cells as written, or "00123" loses its zeros and "1-2" turns into a date.
  return XLSX.read(decodeText(bytes), { type: "string", raw: true });
}

/**
 * Parse an .xlsx/.xls/.csv ArrayBuffer into canonical-key rows for the given
 * column schema. Header matching is alias-based and forgiving of
 * case/spacing. Shared by the admin catalog import (IMPORT_COLUMNS[kind])
 * and the customer-facing "Загрузить ТЗ" matcher (its own column schema) —
 * neither owns this parser.
 */
export function parseSheet(buffer: ArrayBuffer, specs: ColumnSpec[]): ParsedSheet {
  const wb = readWorkbook(buffer);
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    return { rows: [], sourceColumns: [], mappedColumns: [], missingRequired: [] };
  }

  // Read as array-of-arrays to capture the raw header row.
  const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
    raw: false,
  });
  if (matrix.length === 0) {
    return { rows: [], sourceColumns: [], mappedColumns: [], missingRequired: [] };
  }

  const aliasIndex = buildAliasIndex(specs);

  const headerRow = matrix[0].map((h) => String(h ?? "").trim());
  // Map each source column index → canonical key (or an "attr:<key>"
  // passthrough for products, or null if unmapped).
  const colKeys: (string | null)[] = headerRow.map(
    (h) => aliasIndex.get(normalizeHeader(h)) ?? attrColumnKey(h)
  );

  const mappedColumns = Array.from(new Set(colKeys.filter((k): k is string => k !== null)));
  const missingRequired = specs
    .filter((s) => s.required && !mappedColumns.includes(s.key))
    .map((s) => s.label);

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const raw = matrix[r];
    if (!raw || raw.every((v) => String(v ?? "").trim() === "")) continue; // skip empty
    const obj: Record<string, string> = {};
    for (let c = 0; c < colKeys.length; c++) {
      const key = colKeys[c];
      if (!key) continue;
      obj[key] = String(raw[c] ?? "").trim();
    }
    rows.push(obj);
  }

  return { rows, sourceColumns: headerRow, mappedColumns, missingRequired };
}

/** Generate a downloadable template workbook (headers + one example row). */
export function buildTemplateWorkbook(
  sheetName: string,
  headers: string[],
  example: (string | number)[]
): ArrayBuffer {
  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { type: "array", bookType: "xlsx" });
}

/** Export arbitrary rows (e.g. the error log) to an .xlsx ArrayBuffer. */
export function rowsToWorkbook(rows: Record<string, unknown>[], sheetName = "Лист1"): ArrayBuffer {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, { type: "array", bookType: "xlsx" });
}
