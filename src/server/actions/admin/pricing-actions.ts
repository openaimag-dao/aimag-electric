"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache-tags";
import { formatTiynExact, tengeToTiyn } from "@/lib/money";
import { requireAdmin } from "@/lib/security/rbac";
import {
  marginRuleSchema,
  supplierFormSchema,
  supplierPriceFormSchema,
  vatRateSchema,
} from "@/lib/validations/admin";
import {
  fail,
  ok,
  toActionError,
  validate,
  type ActionResult,
} from "@/server/actions/action-result";
import { audit } from "@/server/audit";
import { procurementRepository } from "@/server/repositories/admin/procurement-repository";
import { pricingTablesReady } from "@/server/services/price-history";
import { approvalService } from "@/server/services/pricing-service";

/**
 * Costs, margin, VAT and approvals. Administrators only: whoever can change
 * a cost can also get around the ban on selling below it.
 */
async function saving(run: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    if (!(await pricingTablesReady())) {
      return fail("Раздел ещё не включён: в базе нет нужных таблиц");
    }
    const result = await run();
    revalidatePath("/admin/procurement");
    revalidatePath("/admin/margin");
    return result;
  } catch (e) {
    return toActionError(e);
  }
}

export async function saveSupplier(id: string | null, input: unknown): Promise<ActionResult> {
  await requireAdmin();
  return saving(async () => {
    const v = validate(supplierFormSchema, input);
    if (!v.success) return v.result;
    const { bin, contact, phone, email, note, ...rest } = v.data;
    const data = {
      ...rest,
      bin: bin || null,
      contact: contact || null,
      phone: phone || null,
      email: email || null,
      note: note || null,
    };
    const saved = id
      ? await procurementRepository.updateSupplier(id, data)
      : await procurementRepository.createSupplier(data);
    await audit({
      action: id ? "UPDATE" : "CREATE",
      entity: "Supplier",
      entityId: saved.id,
      summary: `Поставщик ${id ? "изменён" : "добавлен"}: ${saved.name}`,
      meta: { vatPayer: saved.vatPayer, active: saved.active },
    });
    return ok();
  });
}

export async function addSupplierPrice(input: unknown): Promise<ActionResult> {
  const actor = await requireAdmin();
  return saving(async () => {
    const v = validate(supplierPriceFormSchema, input);
    if (!v.success) return v.result;
    const { supplierId, productId, amountTenge, extraTenge, vatIncluded, validFrom } = v.data;
    const row = await procurementRepository.addPrice({
      supplierId,
      productId,
      vatIncluded,
      amountTiyn: tengeToTiyn(amountTenge),
      extraTiyn: tengeToTiyn(extraTenge),
      // Midnight in Kazakhstan, as for VAT.
      ...(validFrom ? { validFrom: new Date(`${validFrom}T00:00:00+05:00`) } : {}),
      actorEmail: actor.email,
    });
    await audit({
      action: "CREATE",
      entity: "SupplierPrice",
      entityId: row.id,
      summary: `Закупочная цена добавлена: ${formatTiynExact(row.amountTiyn)}`,
      meta: { supplierId, productId, extraTiyn: row.extraTiyn, vatIncluded },
    });
    return ok();
  });
}

export async function deleteSupplierPrice(id: string): Promise<ActionResult> {
  await requireAdmin();
  return saving(async () => {
    const row = await procurementRepository.removePrice(id);
    await audit({
      action: "DELETE",
      entity: "SupplierPrice",
      entityId: id,
      summary: `Закупочная цена удалена: ${formatTiynExact(row.amountTiyn)}`,
      meta: { supplierId: row.supplierId, productId: row.productId },
    });
    return ok();
  });
}

export async function saveMarginRule(input: unknown): Promise<ActionResult> {
  const actor = await requireAdmin();
  return saving(async () => {
    const v = validate(marginRuleSchema, input);
    if (!v.success) return v.result;
    const { id, minPercent } = v.data;
    await procurementRepository.saveMarginRule(id, minPercent, actor.email);
    await audit({
      action: "UPDATE",
      entity: "MarginRule",
      entityId: id,
      summary: `Минимальная маржа: ${minPercent}%`,
    });
    return ok();
  });
}

export async function removeMarginRule(id: string): Promise<ActionResult> {
  await requireAdmin();
  return saving(async () => {
    await procurementRepository.removeMarginRule(id);
    await audit({
      action: "DELETE",
      entity: "MarginRule",
      entityId: id,
      summary: "Отдельная минимальная маржа категории убрана",
    });
    return ok();
  });
}

export async function saveVatRate(input: unknown): Promise<ActionResult> {
  const actor = await requireAdmin();
  return saving(async () => {
    const v = validate(vatRateSchema, input);
    if (!v.success) return v.result;
    const { effectiveFrom, percent, weArePayer } = v.data;
    await procurementRepository.saveVatRate({
      effectiveFrom: new Date(`${effectiveFrom}T00:00:00Z`),
      percent,
      weArePayer,
      actorEmail: actor.email,
    });
    await audit({
      action: "UPDATE",
      entity: "VatRate",
      entityId: effectiveFrom,
      summary: `НДС с ${effectiveFrom}: ${weArePayer ? `${percent}%` : "не плательщик"}`,
    });
    return ok();
  });
}

/** Agrees to a low price (and writes it) or refuses it. */
export async function decidePriceApproval(id: string, approve: boolean): Promise<ActionResult> {
  const actor = await requireAdmin();
  return saving(async () => {
    const row = await approvalService.decide(String(id), approve === true, actor.email);
    if (!row) return fail("Этот запрос уже решён или заменён новым");
    await audit({
      action: "UPDATE",
      entity: "PriceApproval",
      entityId: id,
      summary: `${approve ? "Низкая цена согласована" : "Низкая цена отклонена"}: ${row.label}, ${formatTiynExact(row.amountTiyn)}`,
      meta: { requestedBy: row.requestedEmail, target: row.target },
    });
    if (approve) {
      for (const path of ["/", "/admin", "/admin/prices", "/admin/quotes", "/admin/history"]) {
        revalidatePath(path);
      }
      revalidatePath("/catalog", "layout");
      revalidatePath("/admin/companies", "layout");
      revalidatePath("/admin/warehouses", "layout");
      revalidateTag(CACHE_TAGS.products);
    }
    return ok();
  });
}
