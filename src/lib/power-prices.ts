import { foldName } from "@/config/product-landings";

interface PricedProduct {
  title: string;
  slug: string;
  price: number | null;
}

export interface PowerPrice {
  /** Rated power, kVA. */
  power: number;
  tmg?: { slug: string; price: number | null };
  tsl?: { slug: string; price: number | null };
}

/** Lowest catalog price of oil (ТМГ) and dry (ТСЛ) transformers for each rated power. */
export function pricesByPower(products: PricedProduct[]): PowerPrice[] {
  const rows = new Map<number, PowerPrice>();
  for (const { title, slug, price } of products) {
    const match = /(ТМГ|ТСЛ)[ -]?(\d+)\//u.exec(foldName(title));
    if (!match) continue;
    const power = Number(match[2]);
    const row = rows.get(power) ?? { power };
    const type = match[1] === "ТМГ" ? "tmg" : "tsl";
    const best = row[type];
    if (!best || (price !== null && (best.price === null || price < best.price))) {
      row[type] = { slug, price };
    }
    rows.set(power, row);
  }
  return [...rows.values()].sort((a, b) => a.power - b.power);
}
