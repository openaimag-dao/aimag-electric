"use server";

import { revalidatePath } from "next/cache";

import { dealAdminRepository, quoteAdminRepository } from "@/server/repositories/admin";
import { dealFormSchema, dealMoveSchema } from "@/lib/validations/crm";
import {
  createDealWithHistory,
  updateDealWithHistory,
} from "@/server/services/crm-deadline-service";
import { storedTotal, tengeToTiyn } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { ok, fail, validate, prismaError, type ActionResult } from "@/server/actions/action-result";
import { requireStaff } from "@/lib/security/rbac";
import { audit } from "@/server/audit";

function revalidate() {
  revalidatePath("/admin/crm/tasks");
  revalidatePath("/admin/quotes");
  revalidatePath("/admin/crm/deals");
}

function amount(amountTenge: number | "" | undefined): number | null {
  if (amountTenge === "" || amountTenge === undefined) return null;
  return tengeToTiyn(amountTenge);
}

const MOVED = "Стадию уже изменил другой сотрудник. Обновите страницу.";

export async function createDeal(input: unknown): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(dealFormSchema, input);
  if (!v.success) return v.result;
  const d = v.data;
  try {
    const deal = await createDealWithHistory(
      {
        title: d.title,
        stage: d.stage,
        amount: amount(d.amountTenge),
        probability: d.probability,
        expectedAt: d.expectedAt ? new Date(d.expectedAt) : null,
        lostReason: d.stage === "LOST" ? d.lostReason || null : null,
        customer: { connect: { id: d.customerId } },
        ...(d.ownerId ? { owner: { connect: { id: d.ownerId } } } : {}),
      },
      actor
    );
    await audit({
      action: "CREATE",
      entity: "Deal",
      entityId: deal.id,
      summary: `Сделка создана: ${d.title}`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function updateDeal(
  id: string,
  input: unknown,
  seenStage?: string
): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(dealFormSchema, input);
  if (!v.success) return v.result;
  const d = v.data;
  try {
    const result = await updateDealWithHistory(
      id,
      {
        title: d.title,
        stage: d.stage,
        amount: amount(d.amountTenge),
        probability: d.probability,
        expectedAt: d.expectedAt ? new Date(d.expectedAt) : null,
        lostReason: d.stage === "LOST" ? d.lostReason || null : null,
        customer: { connect: { id: d.customerId } },
        owner: d.ownerId ? { connect: { id: d.ownerId } } : { disconnect: true },
      },
      actor,
      { seenStage }
    );
    if (result === "missing") return fail("Запись не найдена");
    if (result === "moved") return fail(MOVED);
    await audit({
      action: "UPDATE",
      entity: "Deal",
      entityId: id,
      summary: `Сделка изменена: ${d.title}`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function setDealStage(
  id: string,
  stage: string,
  seenStage: string,
  lostReason?: string
): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(dealMoveSchema, { stage, lostReason });
  if (!v.success) {
    return fail(v.result.fieldErrors?.lostReason ?? "Некорректная стадия");
  }
  const reason = v.data.stage === "LOST" ? (v.data.lostReason ?? null) : null;
  try {
    const result = await updateDealWithHistory(
      id,
      { stage: v.data.stage, lostReason: reason },
      actor,
      { seenStage, suggestProbability: true }
    );
    if (result === "missing") return fail("Запись не найдена");
    if (result === "moved") return fail(MOVED);
    await audit({
      action: "UPDATE",
      entity: "Deal",
      entityId: id,
      summary: `Стадия сделки изменена: ${result.from} → ${v.data.stage}`,
      ...(reason ? { meta: { lostReason: reason } } : {}),
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

/** A deal for a request, so that it gets into the pipeline without retyping. */
export async function createDealFromQuote(quoteId: string): Promise<ActionResult<{ id: string }>> {
  const actor = await requireStaff();
  try {
    const quote = await quoteAdminRepository.byId(quoteId);
    if (!quote) return fail("Заявка не найдена");
    if (!quote.customerId) return fail("Заявка не связана с клиентом в CRM");
    const customer = await prisma.customer.findUnique({ where: { id: quote.customerId } });
    const total = quote.items.reduce((s, i) => s + (i.amountTiyn ?? 0) * i.qty, 0);
    const deal = await createDealWithHistory(
      {
        title: quote.title || `Заявка: ${quote.company}`,
        // Lines "по запросу" have no price yet, so the total would be too low.
        amount: quote.items.every((i) => i.amountTiyn !== null) ? storedTotal(total) : null,
        customer: { connect: { id: quote.customerId } },
        quote: { connect: { id: quoteId } },
        owner: { connect: { id: customer?.ownerId ?? actor.id } },
      },
      actor
    );
    await audit({
      action: "CREATE",
      entity: "Deal",
      entityId: deal.id,
      summary: `Сделка создана из заявки: ${deal.title}`,
      meta: { quoteId },
    });
    revalidate();
    return ok({ id: deal.id });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return fail("Сделка по этой заявке уже есть");
    return fail(prismaError(e));
  }
}

export async function deleteDeal(id: string): Promise<ActionResult> {
  await requireStaff();
  try {
    await dealAdminRepository.remove(id);
    await audit({
      action: "DELETE",
      entity: "Deal",
      entityId: id,
      summary: `Сделка удалена (${id})`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
