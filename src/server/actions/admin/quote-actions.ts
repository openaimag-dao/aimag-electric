"use server";

import { revalidatePath } from "next/cache";

import { quoteAdminRepository } from "@/server/repositories/admin";
import { quoteStatus } from "@/lib/validations/admin";
import { ok, fail, prismaError, type ActionResult } from "@/server/actions/action-result";
import { requireStaff } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { tengeToTiyn } from "@/lib/money";
import { recordReply } from "@/server/services/crm-deadline-service";
import { guardPrice, lowQuoteItems } from "@/server/services/pricing-service";

function revalidate() {
  revalidatePath("/admin/quotes");
  revalidatePath("/admin");
  revalidatePath("/admin/crm/tasks");
}

export async function setQuoteStatus(id: string, status: string): Promise<ActionResult> {
  const actor = await requireStaff();
  const parsed = quoteStatus.safeParse(status);
  if (!parsed.success) return fail("Некорректный статус");
  try {
    // Not sent to a customer, nor closed as won, with a price nobody allowed.
    const low = ["SENT", "WON"].includes(parsed.data) ? await lowQuoteItems(id) : [];
    if (low.length > 0 && actor.role !== "ADMIN") {
      return fail(
        `Цена ниже допустимой: ${low.join(", ")}. Измените её или укажите причину, чтобы отправить на согласование.`
      );
    }
    const before = await quoteAdminRepository.byId(id);
    await quoteAdminRepository.updateStatus(id, parsed.data);
    if (before?.status === "NEW" && parsed.data !== "NEW") await recordReply(id, actor);
    await audit({
      action: "UPDATE",
      entity: "Quote",
      entityId: id,
      summary: `Статус КП изменён: ${parsed.data}`,
      ...(low.length > 0 ? { meta: { belowFloor: low } } : {}),
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

/**
 * Sets the unit price staff quotes a line at — a quote's item price was
 * previously frozen at whatever the customer's cart showed on submission,
 * with no way for staff to adjust it before sending the КП.
 */
export async function updateQuoteItemPrice(
  itemId: string,
  priceTenge: number | null,
  reason?: string
): Promise<ActionResult> {
  const actor = await requireStaff();
  if (priceTenge !== null && (!Number.isFinite(priceTenge) || priceTenge < 0)) {
    return fail("Некорректная цена");
  }
  try {
    const item = await quoteAdminRepository.itemById(itemId);
    if (!item) return fail("Запись не найдена");
    const stopped =
      item.productId &&
      (await guardPrice({
        target: { target: "QUOTE_ITEM", productId: item.productId, itemId },
        label: item.sku ? `${item.title} (${item.sku})` : item.title,
        amountTiyn: priceTenge !== null ? tengeToTiyn(priceTenge) : null,
        reason,
        actor,
      }));
    if (stopped) return stopped;
    await quoteAdminRepository.updateItemPrice(
      itemId,
      priceTenge !== null ? tengeToTiyn(priceTenge) : null
    );
    await audit({
      action: "UPDATE",
      entity: "QuoteItem",
      entityId: itemId,
      summary: `Цена позиции КП изменена`,
      meta: { priceTenge },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function deleteQuote(id: string): Promise<ActionResult> {
  await requireStaff();
  try {
    await quoteAdminRepository.remove(id);
    await audit({
      action: "DELETE",
      entity: "Quote",
      entityId: id,
      summary: `КП удалено (${id})`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
