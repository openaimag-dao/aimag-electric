export interface ParsedSkuLine {
  sku: string;
  qty: number;
  raw: string;
}

const MAX_LINES = 200;

// Placeholder used to mask a decimal comma ("2,5") before tokenizing — comma
// is also a valid field separator ("KAB-1001, 10"), so the two would
// otherwise collide. No real SKU or pasted quantity will ever contain this
// literal token, so it's safe as a stand-in.
const DECIMAL_MASK = "@@DEC@@";

/**
 * Parses "Быстрый заказ" free text into SKU + quantity pairs. Accepts one
 * item per line, SKU and an optional quantity separated by whitespace, a
 * semicolon, a tab, or a comma (e.g. "KAB-1001 10", "KAB-1001\t10",
 * "KAB-1001, 10", or just "KAB-1001" for qty 1). A comma between two digits
 * ("2,5") is treated as a Russian decimal point, not a separator.
 */
export function parseSkuLines(text: string): ParsedSkuLine[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, MAX_LINES)
    .map((raw) => {
      const masked = raw.replace(/(\d),(\d)/g, `$1${DECIMAL_MASK}$2`);
      const parts = masked.split(/[\s,;\t]+/).filter(Boolean);
      const last = (parts[parts.length - 1] ?? "").replace(DECIMAL_MASK, ".");
      const lastIsQty = parts.length > 1 && /^\d+(\.\d+)?$/.test(last);
      const qty = lastIsQty ? Number(last) : 1;
      const sku = (lastIsQty ? parts.slice(0, -1) : parts).join(" ").replace(DECIMAL_MASK, ",");
      return { sku, qty: qty > 0 ? qty : 1, raw };
    })
    .filter((l) => l.sku.length > 0);
}

export interface PastedSpecLine {
  raw: string;
  /** Cells/tokens that might be the article number, most likely first. */
  candidates: string[];
  qty: number;
}

const NUM_RE = /^\d+([.,]\d+)?$/;

/**
 * A list pasted straight from Excel/1C/a PDF: rows of tab-separated cells such
 * as "1 ⇥ Автомат ВА47-29 ⇥ AVT-1039 ⇥ 5 ⇥ шт", or plain "KAB-1001 10" lines.
 * Every cell except the quantity is offered as an article candidate, because
 * the article column differs from file to file (and some articles are numbers).
 */
export function parsePastedSpec(text: string): PastedSpecLine[] {
  const out: PastedSpecLine[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const raw = rawLine.trim();
    if (!raw) continue;
    if (out.length >= MAX_LINES) break;
    if (!rawLine.includes("\t")) {
      const [line] = parseSkuLines(raw);
      if (!line) continue;
      const tokens = line.sku.split(/\s+/).filter((t) => t.length >= 2);
      out.push({ raw, candidates: unique([line.sku, ...tokens]), qty: line.qty });
      continue;
    }
    const cells = rawLine
      .split("\t")
      .map((c) => c.trim())
      .filter(Boolean);
    // A leading row number ("1", "2.") is not a quantity or an article.
    const body = cells.length >= 3 && /^\d{1,3}\.?$/.test(cells[0]) ? cells.slice(1) : cells;
    let qtyIndex = -1;
    for (let i = body.length - 1; i >= 1; i--) {
      if (NUM_RE.test(body[i])) {
        qtyIndex = i;
        break;
      }
    }
    const qty = qtyIndex >= 0 ? Number(body[qtyIndex].replace(",", ".")) : 1;
    const candidates = body.filter((c, i) => i !== qtyIndex && c.length >= 2 && c.length <= 60);
    if (candidates.length === 0) continue;
    // Article-looking cells (letters+digits, no spaces) before long names.
    candidates.sort((a, b) => articleScore(b) - articleScore(a));
    out.push({ raw, candidates: unique(candidates), qty: qty > 0 ? qty : 1 });
  }
  return out;
}

function articleScore(cell: string): number {
  let s = 0;
  if (!/\s/.test(cell)) s += 2;
  if (/\d/.test(cell)) s += 1;
  if (/[-_/.]/.test(cell)) s += 1;
  if (cell.length > 30) s -= 2;
  return s;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
