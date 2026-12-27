import { formatTenge } from "@/lib/money";

/**
 * Concrete line poles (СВ95…СВ164) are priced per order: the catalog holds the lowest price,
 * so every place that shows it says «от». Kept free of the catalog config so client
 * components can use it.
 */
const STARTING_PRICE_TITLE = /^(Стойка железобетонная|Опоры ж-б) .*СВ ?\d{2,3} ?-/iu;

export function isStartingPrice(title: string): boolean {
  return STARTING_PRICE_TITLE.test(title);
}

/** «от 70 000 ₸» for starting prices, «70 000 ₸» for the rest. `from` is a template with {price}. */
export function catalogPrice(title: string, price: number, from = "от {price}"): string {
  const amount = formatTenge(price);
  return isStartingPrice(title) ? from.replace("{price}", amount) : amount;
}
