"use server";

import { revalidatePath } from "next/cache";

import { orderAdminRepository } from "@/server/repositories/admin";
import {
  orderStatus,
  orderDeliveryFormSchema,
  orderDocumentFormSchema,
} from "@/lib/validations/admin";
import { ok, fail, validate, prismaError, type ActionResult } from "@/server/actions/action-result";
import { requireStaff } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { storeUpload, type StoredFile } from "@/server/services/upload-service";
import { lowQuoteItems } from "@/server/services/pricing-service";

function revalidate(id?: string) {
  revalidatePath("/admin/orders");
  revalidatePath("/admin/quotes");
  if (id) revalidatePath(`/admin/orders/${id}`);
}

/** Phase 16: Quote → Order. Only succeeds for a WON quote that doesn't already have an order. */
export async function createOrderFromQuote(quoteId: string): Promise<ActionResult<{ id: string }>> {
  const actor = await requireStaff();
  try {
    const low = await lowQuoteItems(quoteId);
    if (low.length > 0 && actor.role !== "ADMIN") {
      return fail(
        `Цена ниже допустимой: ${low.join(", ")}. Согласуйте её в КП или попросите администратора создать заказ.`
      );
    }
    const order = await orderAdminRepository.createFromQuote(quoteId);
    await audit({
      action: "CREATE",
      entity: "Order",
      entityId: order.id,
      summary: `Заказ создан из КП ${quoteId}`,
      meta: { quoteId, ...(low.length > 0 ? { belowFloor: low } : {}) },
    });
    revalidate();
    return ok({ id: order.id });
  } catch (e) {
    const message = (e as Error)?.message;
    if (message === "QUOTE_NOT_APPROVED") return fail("КП ещё не одобрено клиентом");
    if (message === "ORDER_ALREADY_EXISTS") return fail("Заказ по этому КП уже создан");
    if (message === "QUOTE_NOT_FOUND") return fail("КП не найдено");
    return fail(prismaError(e));
  }
}

export async function setOrderStatus(id: string, status: unknown): Promise<ActionResult> {
  await requireStaff();
  const parsed = orderStatus.safeParse(status);
  if (!parsed.success) return fail("Некорректный статус");
  try {
    await orderAdminRepository.updateStatus(id, parsed.data);
    await audit({
      action: "UPDATE",
      entity: "Order",
      entityId: id,
      summary: `Статус заказа изменён: ${parsed.data}`,
    });
    revalidate(id);
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function updateOrderDelivery(id: string, input: unknown): Promise<ActionResult> {
  await requireStaff();
  const v = validate(orderDeliveryFormSchema, input);
  if (!v.success) return v.result;
  try {
    await orderAdminRepository.updateDelivery(id, {
      carrier: v.data.carrier || null,
      trackingNumber: v.data.trackingNumber || null,
      estimatedDelivery: v.data.estimatedDelivery ? new Date(v.data.estimatedDelivery) : null,
      actualDelivery: v.data.actualDelivery ? new Date(v.data.actualDelivery) : null,
    });
    await audit({
      action: "UPDATE",
      entity: "Order",
      entityId: id,
      summary: "Доставка заказа обновлена",
    });
    revalidate(id);
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function deleteOrder(id: string): Promise<ActionResult> {
  await requireStaff();
  try {
    await orderAdminRepository.remove(id);
    await audit({
      action: "DELETE",
      entity: "Order",
      entityId: id,
      summary: `Заказ удалён (${id})`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

/** Uploads a real order document to Vercel Blob — same pattern as uploadDocumentFile for products. */
export async function uploadOrderDocumentFile(
  formData: FormData
): Promise<ActionResult<StoredFile>> {
  await requireStaff();
  return storeUpload(formData, "order-documents", ["document"]);
}

export async function addOrderDocument(orderId: string, input: unknown): Promise<ActionResult> {
  await requireStaff();
  const v = validate(orderDocumentFormSchema, input);
  if (!v.success) return v.result;
  try {
    await orderAdminRepository.addDocument(orderId, {
      title: v.data.title,
      kind: v.data.kind,
      url: v.data.url,
      size: v.data.size || null,
    });
    await audit({
      action: "CREATE",
      entity: "OrderDocument",
      entityId: orderId,
      summary: `Документ добавлен к заказу: ${v.data.title}`,
      meta: { orderId },
    });
    revalidate(orderId);
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function removeOrderDocument(id: string): Promise<ActionResult> {
  await requireStaff();
  try {
    await orderAdminRepository.removeDocument(id);
    await audit({
      action: "DELETE",
      entity: "OrderDocument",
      entityId: id,
      summary: `Документ заказа удалён (${id})`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
