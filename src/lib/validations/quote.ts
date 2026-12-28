import { z } from "zod";
import { campaignSchema } from "@/lib/campaign-attribution";

/** One cart line submitted with the КП request — see src/types/cart.ts. */
export const quoteItemSchema = z.object({
  productId: z.string().min(1).max(60),
  sku: z.string().max(60).optional().or(z.literal("")),
  title: z.string().min(1).max(300),
  qty: z.number().positive().max(1_000_000),
  unit: z.string().min(1).max(20),
  priceTenge: z.number().nonnegative().max(1_000_000_000).nullable(),
  note: z.string().max(500).nullable().optional(),
});

export const quoteSchema = z
  .object({
    title: z
      .string()
      .max(160, "Название проекта — не более 160 символов")
      .optional()
      .or(z.literal("")),
    campaign: campaignSchema.optional().catch(undefined),
    sourcePath: z
      .string()
      .max(300)
      .regex(/^\/(?!\/)[^?#]*$/)
      .optional(),
    company: z.string().min(2, "Укажите название компании").max(120, "Слишком длинное название"),
    name: z.string().min(2, "Укажите контактное лицо").max(80, "Слишком длинное имя"),
    phone: z
      .string()
      .min(1, "Укажите телефон")
      .min(6, "Номер слишком короткий")
      .regex(/^[+\d][\d\s()-]{5,}$/, "Некорректный номер телефона"),
    email: z.string().email("Некорректный e-mail").optional().or(z.literal("")),
    message: z.string().max(2000, "Слишком длинное сообщение").optional().or(z.literal("")),
    items: z.array(quoteItemSchema).max(200).optional(),
    /** Photos/files the customer attaches to the request (what they need a quote for, the part to match, etc.) — same pattern as dataCenterQuoteSchema's `documents`. */
    documents: z
      .array(
        z.object({ title: z.string().max(260), url: z.string().url(), size: z.string().max(20) })
      )
      .max(10)
      .optional(),
    /** Made once per filled-in form, so a repeated send is recognised. */
    submissionId: z.string().uuid().optional(),
    /** Cloudflare Turnstile token — present only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. */
    turnstileToken: z.string().optional(),
  })
  .refine((v) => (v.items && v.items.length > 0) || (v.message && v.message.trim().length >= 5), {
    message: "Опишите позицию или добавьте товары в корзину",
    path: ["message"],
  });

export type QuoteInput = z.infer<typeof quoteSchema>;
export type QuoteItemInput = z.infer<typeof quoteItemSchema>;
