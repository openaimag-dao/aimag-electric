"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { priceAdminRepository, productAdminRepository } from "@/server/repositories/admin";
import { priceFormSchema } from "@/lib/validations/admin";
import { ok, fail, validate, prismaError, type ActionResult } from "@/server/actions/action-result";
import { tengeToTiyn } from "@/lib/money";
import { requireStaff } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { guardPrice } from "@/server/services/pricing-service";
import { undoBulkPrices } from "@/server/services/price-history";
import type { SessionUser } from "@/server/auth/session";
import type { PriceFormInput } from "@/lib/validations/admin";

function revalidate() {
  revalidatePath("/admin/prices");
  revalidatePath("/admin/products");
  revalidatePath("/admin/warehouses", "layout");
  revalidatePath("/catalog", "layout");
  revalidatePath("/");
  revalidateTag(CACHE_TAGS.products);
}

// Форма принимает тенге; в БД цена хранится в тиынах (×100).
function amountTiyn(amountTenge: number | "" | undefined): number | null {
  if (amountTenge === "" || amountTenge === undefined) return null;
  return tengeToTiyn(amountTenge);
}

/** Null = may be written (see guardPrice). */
async function guard(data: PriceFormInput, actor: SessionUser, reason?: string) {
  const { productId, kind, minQty } = data;
  const product = await productAdminRepository.byId(productId);
  if (!product) return fail("Товар не найден");
  return guardPrice({
    target: { target: "PRICE", productId, kind, minQty },
    label: `${product.title} (${product.sku})`,
    amountTiyn: amountTiyn(data.amountTenge),
    reason,
    actor,
  });
}

/** `reason` is asked for when the price is below cost or the lowest margin. */
export async function createPrice(input: unknown, reason?: string): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(priceFormSchema, input);
  if (!v.success) return v.result;
  try {
    const stopped = await guard(v.data, actor, reason);
    if (stopped) return stopped;
    const price = await priceAdminRepository.create(
      {
        kind: v.data.kind,
        amount: amountTiyn(v.data.amountTenge),
        minQty: v.data.minQty,
        productId: v.data.productId,
      },
      actor.email
    );
    await audit({
      action: "CREATE",
      entity: "Price",
      entityId: price.id,
      summary: `Цена (${v.data.kind}) добавлена для товара ${v.data.productId}`,
      meta: { productId: v.data.productId, kind: v.data.kind, amountTenge: v.data.amountTenge },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function updatePrice(
  id: string,
  input: unknown,
  reason?: string
): Promise<ActionResult> {
  const actor = await requireStaff();
  const v = validate(priceFormSchema, input);
  if (!v.success) return v.result;
  try {
    const stopped = await guard(v.data, actor, reason);
    if (stopped) return stopped;
    await priceAdminRepository.update(
      id,
      {
        kind: v.data.kind,
        amount: amountTiyn(v.data.amountTenge),
        minQty: v.data.minQty,
        productId: v.data.productId,
      },
      actor.email
    );
    await audit({
      action: "UPDATE",
      entity: "Price",
      entityId: id,
      summary: `Цена (${v.data.kind}) изменена для товара ${v.data.productId}`,
      meta: { productId: v.data.productId, kind: v.data.kind, amountTenge: v.data.amountTenge },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

/**
 * Adjusts the BASE price of every selected product by a percentage in one
 * shot — the bulk toolbar's price control. A percentage, not an absolute
 * value: a bulk-selected set typically spans very differently priced
 * products (a cable at 500 ₸/м next to a cabinet at 500 000 ₸), so "set
 * price to X" would be meaningless across the whole selection the way it is
 * for category/brand/status. For an arbitrary set of new absolute prices,
 * the existing XLSX export → edit → import path already covers it.
 */
export async function bulkAdjustProductPrices(
  ids: string[],
  percent: number
): Promise<ActionResult<{ count: number; skipped: string[] }>> {
  const actor = await requireStaff();
  if (ids.length === 0) return fail("Не выбрано ни одного товара");
  if (!Number.isFinite(percent) || percent === 0) return fail("Укажите процент изменения");
  if (percent <= -100) return fail("Изменение не может обнулить или сделать цену отрицательной");
  try {
    const result = await priceAdminRepository.bulkAdjustBasePrice(ids, percent, actor.email);
    await audit({
      action: "UPDATE",
      entity: "Price",
      summary: `Массовое изменение цены: ${result.count} товар(ов), ${percent > 0 ? "+" : ""}${percent}%`,
      entityId: result.batchId,
      meta: { ids, percent, skipped: result.skipped },
    });
    revalidate();
    return ok({ count: result.count, skipped: result.skipped });
  } catch (e) {
    return fail(prismaError(e));
  }
}

/** Brings back the prices of one bulk change, except those changed since. */
export async function undoBulkPriceChange(
  batchId: string
): Promise<ActionResult<{ restored: number; kept: number }>> {
  const actor = await requireStaff();
  try {
    const result = await undoBulkPrices(String(batchId), actor.email);
    if (result === "missing") return fail("Это изменение не найдено");
    if (result === "undone") return fail("Это изменение уже отменено");
    await audit({
      action: "UPDATE",
      entity: "Price",
      entityId: batchId,
      summary: `Массовое изменение цен отменено: возвращено ${result.restored}, оставлено ${result.kept}`,
    });
    revalidatePath("/admin/history");
    revalidate();
    return ok(result);
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function deletePrice(id: string): Promise<ActionResult> {
  const actor = await requireStaff();
  try {
    await priceAdminRepository.remove(id, actor.email);
    await audit({
      action: "DELETE",
      entity: "Price",
      entityId: id,
      summary: `Цена удалена (${id})`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
