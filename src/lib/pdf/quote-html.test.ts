import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { DEFAULT_VAT_RULES, vatOn } from "@/lib/pricing/vat";

import { renderQuoteHtml } from "./quote-html";

const html = (vat: { percent: number; weArePayer: boolean }) =>
  renderQuoteHtml({
    id: "q1",
    company: "ТОО Тест",
    name: "Тест",
    phone: "+7 700 000 00 00",
    createdAt: new Date("2026-05-01"),
    vat,
    items: [{ sku: "A-1", title: "Кабель", qty: 2, unit: "м", amountTiyn: 10_000 }],
  } as Parameters<typeof renderQuoteHtml>[0]);

describe("НДС в PDF коммерческого предложения", () => {
  it("ставка берётся на дату документа", () => {
    expect(html(vatOn(DEFAULT_VAT_RULES, new Date("2026-05-01")))).toContain("с НДС 16%");
    const before = html(vatOn(DEFAULT_VAT_RULES, new Date("2025-12-31T12:00:00Z")));
    expect(before).toContain("с НДС 12%");
    expect(before).not.toContain("НДС 16%");
  });
  it("неплательщик не пишет «с НДС»", () => {
    const text = html({ percent: 16, weArePayer: false });
    expect(text).toContain("без НДС");
    expect(text).not.toContain("с НДС");
  });
});
