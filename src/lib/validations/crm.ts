import { z } from "zod";

import { MAX_STORED_TENGE } from "@/lib/money";

export const customerStatus = z.enum(["LEAD", "ACTIVE", "INACTIVE"]);

export const customerFormSchema = z.object({
  company: z.string().min(2, "Укажите компанию"),
  contact: z.string().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  email: z.union([z.string().email("Некорректный e-mail"), z.literal("")]).optional(),
  city: z.string().optional().or(z.literal("")),
  bin: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  status: customerStatus.default("LEAD"),
  ownerId: z.string().optional().or(z.literal("")),
});
export type CustomerFormInput = z.infer<typeof customerFormSchema>;

export const dealStage = z.enum(["NEW", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]);

const LOST_REASON = "Укажите причину проигрыша";

export const dealFormSchema = z
  .object({
    title: z.string().min(2, "Укажите название сделки"),
    customerId: z.string().min(1, "Выберите клиента"),
    stage: dealStage.default("NEW"),
    amountTenge: z
      .union([
        z.literal(""),
        z.coerce.number().min(0).max(MAX_STORED_TENGE, "Сумма — не больше 21 474 836 ₸"),
      ])
      .optional(),
    probability: z.coerce.number().int().min(0).max(100).default(0),
    expectedAt: z.string().optional().or(z.literal("")),
    ownerId: z.string().optional().or(z.literal("")),
    lostReason: z.string().optional().or(z.literal("")),
  })
  .refine((d) => d.stage !== "LOST" || (d.lostReason ?? "").trim().length > 1, {
    path: ["lostReason"],
    message: LOST_REASON,
  });

export const dealMoveSchema = z
  .object({ stage: dealStage, lostReason: z.string().trim().max(500).optional() })
  .refine((d) => d.stage !== "LOST" || (d.lostReason ?? "").length > 1, {
    path: ["lostReason"],
    message: LOST_REASON,
  });

const wholeOrEmpty = (max: number, message: string) =>
  z.union([z.literal(""), z.coerce.number().int(message).min(0, message).max(max, message)]);

export const stageSettingSchema = z.object({
  stage: dealStage,
  label: z.string().trim().min(2, "Укажите название стадии").max(40, "Не длиннее 40 символов"),
  probability: wholeOrEmpty(100, "Вероятность — целое число от 0 до 100"),
  maxDays: wholeOrEmpty(365, "Дни — целое число от 0 до 365"),
});
export const replyHoursSchema = z.object({
  replyHours: z.union([
    z.literal(""),
    z.coerce
      .number()
      .int("Часы — целое число от 1 до 90")
      .min(1, "Часы — целое число от 1 до 90")
      .max(90, "Часы — целое число от 1 до 90"),
  ]),
});
export type DealFormInput = z.infer<typeof dealFormSchema>;

export const activityType = z.enum(["NOTE", "CALL", "EMAIL", "MEETING", "TASK"]);

export const activityFormSchema = z.object({
  type: activityType.default("NOTE"),
  subject: z.string().min(2, "Укажите тему"),
  body: z.string().optional().or(z.literal("")),
  dueAt: z.string().optional().or(z.literal("")),
  customerId: z.string().optional().or(z.literal("")),
  dealId: z.string().optional().or(z.literal("")),
});
export type ActivityFormInput = z.infer<typeof activityFormSchema>;
