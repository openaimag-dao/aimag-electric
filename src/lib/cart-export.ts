import type { CartItem } from "@/types/cart";
import { formatTenge } from "@/lib/money";

export const SPEC_HEADER = [
  "№",
  "Артикул",
  "Наименование",
  "Кол-во",
  "Ед.",
  "Цена с НДС, ₸",
  "Сумма с НДС, ₸",
];

/** Cart lines as spreadsheet rows (numbers stay numbers, "по запросу" for unpriced). */
export function cartToRows(items: CartItem[]): (string | number)[][] {
  return items.map((item, i) => [
    i + 1,
    item.sku,
    item.title,
    item.qty,
    item.unit,
    item.priceTenge ?? "по запросу",
    item.priceTenge !== null ? Math.round(item.priceTenge * item.qty * 100) / 100 : "по запросу",
  ]);
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + (i.priceTenge ?? 0) * i.qty, 0);
}

/** WhatsApp message with the whole cart — the manager can quote straight from it. */
export function cartToWhatsAppText(items: CartItem[], pageUrl?: string): string {
  const lines = items.map(
    (item, i) => `${i + 1}. ${item.title} (арт. ${item.sku}) — ${formatQty(item.qty)} ${item.unit}`
  );
  const total = cartTotal(items);
  const parts = ["Здравствуйте! Прошу КП по списку:", ...lines];
  if (total > 0) {
    const unpriced = items.some((i) => i.priceTenge === null);
    parts.push(
      `Ориентировочно по каталогу: ${formatTenge(total)} с НДС${unpriced ? " (без позиций «по запросу»)" : ""}`
    );
  }
  if (pageUrl) parts.push(pageUrl);
  return parts.join("\n");
}

function formatQty(qty: number): string {
  return Number.isInteger(qty) ? String(qty) : String(qty).replace(".", ",");
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** A standalone printable spec (Save as PDF from the print dialog). */
export function cartToPrintHtml(
  items: CartItem[],
  opts: { company: string; phone: string; email: string; date: string }
): string {
  const rows = cartToRows(items)
    .map(
      (r) =>
        `<tr>${r
          .map((c, i) => {
            const v = typeof c === "number" && i >= 5 ? formatTenge(c) : String(c);
            return `<td${i === 0 || i >= 3 ? ' class="n"' : ""}>${escapeHtml(v)}</td>`;
          })
          .join("")}</tr>`
    )
    .join("");
  const total = cartTotal(items);
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Спецификация ${escapeHtml(opts.date)}</title>
<style>
body{font:13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0e1622;margin:24px}
h1{font-size:20px;margin:0 0 4px}p{margin:0 0 12px;color:#4b5563}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #d1d5db;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f3f4f6;font-weight:600}td.n{text-align:right;white-space:nowrap}
.total{margin-top:12px;text-align:right;font-weight:700;font-size:15px}.note{margin-top:16px;font-size:12px;color:#6b7280}
@media print{body{margin:0}}
</style></head><body>
<h1>Спецификация</h1>
<p>${escapeHtml(opts.company)} · ${escapeHtml(opts.phone)} · ${escapeHtml(opts.email)} · ${escapeHtml(opts.date)}</p>
<table><thead><tr>${SPEC_HEADER.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
${total > 0 ? `<div class="total">Итого по позициям с ценой: ${escapeHtml(formatTenge(total))}</div>` : ""}
<p class="note">Цены ориентировочные, с НДС 16%, без доставки. Итоговую стоимость и наличие подтвердим в коммерческом предложении.</p>
</body></html>`;
}
