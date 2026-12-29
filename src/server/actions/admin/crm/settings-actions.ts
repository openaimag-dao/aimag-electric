"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/security/rbac";
import { replyHoursSchema, stageSettingSchema } from "@/lib/validations/crm";
import { fail, ok, prismaError, validate, type ActionResult } from "@/server/actions/action-result";
import { audit } from "@/server/audit";
import { crmTablesReady } from "@/server/services/crm-deadline-service";

const NOT_READY = "Настройки ещё не включены: примените миграцию 20261230000000_crm_deadlines";

export async function saveStageSetting(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const v = validate(stageSettingSchema, input);
  if (!v.success) return v.result;
  if (!(await crmTablesReady())) return fail(NOT_READY);
  const { stage, label } = v.data;
  const data = {
    label,
    probability: v.data.probability === "" ? null : v.data.probability,
    maxDays: v.data.maxDays === "" ? null : v.data.maxDays,
  };
  try {
    await prisma.dealStageSetting.upsert({
      where: { stage },
      create: { stage, ...data },
      update: data,
    });
    await audit({
      action: "UPDATE",
      entity: "CrmSetting",
      entityId: stage,
      summary: `Стадия воронки настроена: ${label}`,
      meta: data,
    });
    revalidatePath("/admin/crm", "layout");
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function saveReplyHours(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const v = validate(replyHoursSchema, input);
  if (!v.success) return v.result;
  if (!(await crmTablesReady())) return fail(NOT_READY);
  const replyHours = v.data.replyHours === "" ? null : v.data.replyHours;
  try {
    await prisma.crmSetting.upsert({
      where: { id: "default" },
      create: { id: "default", replyHours },
      update: { replyHours },
    });
    await audit({
      action: "UPDATE",
      entity: "CrmSetting",
      entityId: "default",
      summary: "Срок ответа на заявку изменён",
      meta: { replyHours },
    });
    revalidatePath("/admin", "layout");
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
