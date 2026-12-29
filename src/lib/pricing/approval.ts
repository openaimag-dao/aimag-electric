import { z } from "zod";

/** What gets written once a low price is approved; also PriceApproval.payload. */
export const priceTarget = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("PRICE"),
    productId: z.string(),
    kind: z.enum(["BASE", "WHOLESALE", "PROMO"]),
    minQty: z.number().positive(),
  }),
  z.object({
    target: z.literal("COMPANY_PRICE"),
    productId: z.string(),
    companyId: z.string(),
  }),
  z.object({
    target: z.literal("QUOTE_ITEM"),
    productId: z.string(),
    itemId: z.string(),
  }),
]);
export type PriceTarget = z.infer<typeof priceTarget>;

export const PRICE_TARGET_LABELS: Record<PriceTarget["target"], string> = {
  PRICE: "Цена в каталоге",
  COMPANY_PRICE: "Цена компании",
  QUOTE_ITEM: "Позиция КП",
};

export const MIN_REASON_LENGTH = 5;
