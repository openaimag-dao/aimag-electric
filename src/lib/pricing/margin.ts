import { vatOn, type VatRule } from "@/lib/pricing/vat";

/**
 * Cost and margin. All amounts are integer тиын per product unit; selling
 * prices include VAT, as shown on the site. Margin is counted without VAT:
 * what we collect for the state is not our income, and what we reclaim is not
 * our cost — so the tax is never counted twice.
 */
export interface Offer {
  amountTiyn: number;
  vatIncluded: boolean;
  extraTiyn: number;
  validFrom: Date;
  supplierVatPayer: boolean;
}

/** What one unit costs us, without VAT we get back. */
export function unitCost(offer: Offer, rules: readonly VatRule[]): number {
  const { percent, weArePayer } = vatOn(rules, offer.validFrom);
  const k = 1 + percent / 100;
  let cost = offer.amountTiyn;
  if (offer.supplierVatPayer) {
    if (weArePayer && offer.vatIncluded) cost /= k;
    if (!weArePayer && !offer.vatIncluded) cost *= k;
  }
  return cost + offer.extraTiyn;
}

function saleWithoutVat(price: number, vat: VatRule): number {
  return vat.weArePayer ? price / (1 + vat.percent / 100) : price;
}

/** Share of the price (without VAT) that stays with us, in percent. */
export function marginPercent(price: number, cost: number, vat: VatRule): number {
  const net = saleWithoutVat(price, vat);
  return net > 0 ? ((net - cost) / net) * 100 : -100;
}

/** The lowest selling price, VAT included, that gives this margin. */
export function floorPrice(cost: number, minPercent: number, vat: VatRule): number {
  const net = cost / (1 - minPercent / 100);
  // The small step keeps 116 000.00000001 from becoming 116 001.
  return Math.ceil((vat.weArePayer ? net * (1 + vat.percent / 100) : net) - 1e-4);
}

export interface PriceCheck {
  marginPercent: number;
  /** The lowest price allowed without permission. */
  floorTiyn: number;
  belowCost: boolean;
  belowMargin: boolean;
}

export function checkPrice(
  price: number,
  cost: number,
  minPercent: number,
  vat: VatRule
): PriceCheck {
  const floorTiyn = floorPrice(cost, minPercent, vat);
  return {
    marginPercent: marginPercent(price, cost, vat),
    floorTiyn,
    belowCost: price < floorPrice(cost, 0, vat),
    belowMargin: price < floorTiyn,
  };
}

/** "12,5%"; a loss too small for one digit still shows as a loss. */
export function formatPercent(percent: number): string {
  if (percent < 0 && percent > -0.1) return "меньше 0%";
  return `${(Math.round(percent * 10) / 10).toLocaleString("ru-RU")}%`;
}
