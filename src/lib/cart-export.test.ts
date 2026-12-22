import { describe, expect, it } from "vitest";

import { cartToRows, cartToWhatsAppText, cartToPrintHtml } from "./cart-export";
import type { CartItem } from "@/types/cart";

const items: CartItem[] = [
  {
    productId: "1",
    slug: "a",
    sku: "KAB-1001",
    title: "Кабель ВВГнг 3×2,5",
    unit: "м",
    priceTenge: 500,
    qty: 100,
  },
  {
    productId: "2",
    slug: "b",
    sku: "889",
    title: "Изолятор <ШС-10>",
    unit: "шт",
    priceTenge: null,
    qty: 2.5,
  },
];

describe("cart export", () => {
  it("builds spreadsheet rows", () => {
    expect(cartToRows(items)).toEqual([
      [1, "KAB-1001", "Кабель ВВГнг 3×2,5", 100, "м", 500, 50000],
      [2, "889", "Изолятор <ШС-10>", 2.5, "шт", "по запросу", "по запросу"],
    ]);
  });

  it("builds a WhatsApp message with every line", () => {
    const text = cartToWhatsAppText(items);
    expect(text).toContain("1. Кабель ВВГнг 3×2,5 (арт. KAB-1001) — 100 м");
    expect(text).toContain("2. Изолятор <ШС-10> (арт. 889) — 2,5 шт");
    expect(text).toContain("без позиций «по запросу»");
  });

  it("escapes HTML in the printable spec", () => {
    const html = cartToPrintHtml(items, { company: "A", phone: "1", email: "e", date: "d" });
    expect(html).not.toContain("<ШС-10>");
    expect(html).toContain("&#60;ШС-10&#62;");
  });
});
