import "server-only";

import { Prisma } from "@prisma/client";

import { formatTiynExact } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  MIN_REASON_LENGTH,
  priceTarget,
  PRICE_TARGET_LABELS,
  type PriceTarget,
} from "@/lib/pricing/approval";
import { checkPrice, unitCost, type PriceCheck } from "@/lib/pricing/margin";
import { mergeVatRules, vatOn, type VatRule } from "@/lib/pricing/vat";
import { fail, type ActionResult } from "@/server/actions/action-result";
import { audit } from "@/server/audit";
import type { SessionUser } from "@/server/auth/session";
import { openHistory, pricingTablesReady, type Db } from "@/server/services/price-history";

/** Cost, margin and the rule "no price below cost without permission". */

export const DEFAULT_MARGIN_RULE = "default";

/** VAT rules in force, saved ones included. Safe before the migration. */
export async function vatRules(db: Db = prisma): Promise<VatRule[]> {
  if (!(await pricingTablesReady())) return mergeVatRules([]);
  return mergeVatRules(await db.vatRate.findMany());
}

export interface Pricing {
  /** Null = the cost isn't known, so there is nothing to compare with. */
  check(productId: string, amountTiyn: number): PriceCheck | null;
  cost(productId: string): number | null;
}

/**
 * Costs of these products now. With several suppliers the cheapest offer
 * counts: that is what the product can be bought for. Call
 * pricingTablesReady() first; `db` may be a transaction.
 */
export async function loadPricing(productIds: string[], db: Db = prisma): Promise<Pricing> {
  const now = new Date();
  const ids = [...new Set(productIds)];
  const [offers, margins, savedVat] = [
    await db.supplierPrice.findMany({
      where: { productId: { in: ids }, validFrom: { lte: now }, supplier: { active: true } },
      orderBy: [{ validFrom: "desc" }, { createdAt: "desc" }],
      include: {
        supplier: { select: { vatPayer: true } },
        product: { select: { categoryId: true } },
      },
    }),
    await db.marginRule.findMany(),
    await db.vatRate.findMany(),
  ];
  const rules = mergeVatRules(savedVat);
  const vat = vatOn(rules, now);
  const minMargin = new Map(margins.map((m) => [m.id, m.minPercent]));

  const seen = new Set<string>();
  const known = new Map<string, { cost: number; minPercent: number }>();
  for (const o of offers) {
    const key = `${o.productId}:${o.supplierId}`;
    if (seen.has(key)) continue; // an older price of the same supplier
    seen.add(key);
    const cost = unitCost({ ...o, supplierVatPayer: o.supplier.vatPayer }, rules);
    const best = known.get(o.productId);
    if (best && best.cost <= cost) continue;
    const minPercent =
      minMargin.get(o.product.categoryId) ?? minMargin.get(DEFAULT_MARGIN_RULE) ?? 0;
    known.set(o.productId, { cost, minPercent });
  }
  return {
    cost: (id) => known.get(id)?.cost ?? null,
    check(id, amount) {
      const k = known.get(id);
      return k ? checkPrice(amount, k.cost, k.minPercent, vat) : null;
    },
  };
}

/** The record a target writes to; minQty isn't part of it. */
function targetKey(t: PriceTarget): string {
  if (t.target === "PRICE") return `PRICE:${t.productId}:${t.kind}`;
  if (t.target === "COMPANY_PRICE") return `COMPANY:${t.companyId}:${t.productId}`;
  return `QUOTE:${t.itemId}`;
}

async function approvalsFor(db: Db, target: PriceTarget, where: Prisma.PriceApprovalWhereInput) {
  const rows = await db.priceApproval.findMany({
    where: { ...where, target: target.target, productId: target.productId },
  });
  return rows.filter((r) => targetKey(priceTarget.parse(r.payload)) === targetKey(target));
}

/**
 * Whether a quote line costs no less than what this customer may buy it for
 * anyway: the catalog price or the price agreed with their company.
 */
async function isStandingPrice(db: Db, itemId: string, amount: number): Promise<boolean> {
  const item = await db.quoteItem.findUnique({
    where: { id: itemId },
    select: { productId: true, qty: true, quote: { select: { userId: true } } },
  });
  if (!item?.productId) return false;
  const now = new Date();
  const catalog = await db.price.count({
    where: {
      productId: item.productId,
      amount: { lte: amount },
      minQty: { lte: item.qty },
      validFrom: { lte: now },
      OR: [{ validTo: null }, { validTo: { gte: now } }],
    },
  });
  if (catalog > 0) return true;
  const { userId } = item.quote;
  if (!userId) return false;
  const agreed = await db.companyPrice.count({
    where: {
      productId: item.productId,
      amountTiyn: { lte: amount },
      company: { members: { some: { userId } } },
    },
  });
  return agreed > 0;
}

/**
 * Whether this low price already has permission. For a standing price it ends
 * when the lowest price (`floor`) has risen since: the administrator agreed to
 * a smaller concession. A quoted price was promised to a customer, so it holds.
 */
export async function isAllowed(
  db: Db,
  target: PriceTarget,
  amount: number,
  floor: number
): Promise<boolean> {
  const approved = await approvalsFor(db, target, {
    status: "APPROVED",
    amountTiyn: { lte: amount },
    ...(target.target === "QUOTE_ITEM" ? {} : { floorTiyn: { gte: floor } }),
  });
  if (approved.length > 0) return true;
  return target.target === "QUOTE_ITEM" && isStandingPrice(db, target.itemId, amount);
}

function explain(c: PriceCheck, amount: number): string {
  const problem = c.belowCost ? "ниже себестоимости" : "ниже минимальной маржи";
  return `Цена ${formatTiynExact(amount)} ${problem}. Без согласования — не ниже ${formatTiynExact(c.floorTiyn)}.`;
}

/** Message for an import row whose price is too low; null = fine. */
export async function lowPriceMessage(
  db: Db,
  pricing: Pricing,
  target: PriceTarget,
  amount: number
): Promise<string | null> {
  const check = pricing.check(target.productId, amount);
  if (!check?.belowMargin || (await isAllowed(db, target, amount, check.floorTiyn))) return null;
  return `${explain(check, amount)} Строка не записана: задайте эту цену вручную и укажите причину`;
}

/**
 * Call before writing a price. Returns null when it may be written, otherwise
 * the answer for the form: ask for a reason, or "sent for approval".
 */
export async function guardPrice(input: {
  target: PriceTarget;
  label: string;
  amountTiyn: number | null;
  reason?: string;
  actor: SessionUser;
}): Promise<ActionResult | null> {
  const { target, label, amountTiyn, actor } = input;
  if (!(await pricingTablesReady())) return null;
  const waiting = await approvalsFor(prisma, target, { status: "PENDING" });
  // A newer decision about the same price replaces a request that still waits.
  const replaceWaiting = () =>
    prisma.priceApproval.updateMany({
      where: { id: { in: waiting.map((w) => w.id) }, status: "PENDING" },
      data: { status: "REPLACED" },
    });

  const check =
    amountTiyn === null
      ? null
      : (await loadPricing([target.productId])).check(target.productId, amountTiyn);
  if (
    amountTiyn === null ||
    !check?.belowMargin ||
    (await isAllowed(prisma, target, amountTiyn, check.floorTiyn))
  ) {
    if (waiting.length > 0) await replaceWaiting();
    return null;
  }

  const reason = String(input.reason ?? "")
    .trim()
    .slice(0, 500);
  const message = explain(check, amountTiyn);
  if (reason.length < MIN_REASON_LENGTH) {
    return {
      ...fail(message),
      lowPrice: { message, needsApproval: actor.role !== "ADMIN" },
    };
  }

  const decided = actor.role === "ADMIN";
  await replaceWaiting();
  const approval = await prisma.priceApproval.create({
    data: {
      target: target.target,
      payload: target,
      productId: target.productId,
      label,
      amountTiyn,
      floorTiyn: check.floorTiyn,
      belowCost: check.belowCost,
      marginPercent: check.marginPercent,
      reason,
      requestedById: actor.id,
      requestedEmail: actor.email,
      ...(decided
        ? { status: "APPROVED", decidedEmail: actor.email, decidedAt: new Date() }
        : { status: "PENDING" }),
    },
  });
  await audit({
    action: "CREATE",
    entity: "PriceApproval",
    entityId: approval.id,
    summary: `${decided ? "Низкая цена разрешена" : "Низкая цена отправлена на согласование"}: ${label}, ${formatTiynExact(amountTiyn)}`,
    meta: { target: target.target, floorTiyn: check.floorTiyn, belowCost: check.belowCost, reason },
  });
  return decided ? null : { ok: true, sentForApproval: true };
}

/** Writes an approved price. */
async function writeTarget(tx: Db, target: PriceTarget, amount: number, actorEmail: string) {
  if (target.target === "QUOTE_ITEM") {
    await tx.quoteItem.update({ where: { id: target.itemId }, data: { amountTiyn: amount } });
    return;
  }
  if (target.target === "COMPANY_PRICE") {
    const { companyId, productId } = target;
    await tx.companyPrice.upsert({
      where: { companyId_productId: { companyId, productId } },
      create: { companyId, productId, amountTiyn: amount },
      update: { amountTiyn: amount },
    });
    return;
  }
  const { productId, kind, minQty } = target;
  const where = { productId_kind: { productId, kind } };
  const before = await tx.price.findUnique({ where });
  await tx.price.upsert({
    where,
    create: { productId, kind, minQty, amount },
    update: { minQty, amount },
  });
  const history = await openHistory({ source: "APPROVAL", actorEmail });
  await history.prices(tx, [
    { productId, kind, oldAmount: before?.amount ?? null, newAmount: amount },
  ]);
}

export interface ApprovalRow {
  id: string;
  target: string;
  label: string;
  amountTiyn: number;
  floorTiyn: number;
  belowCost: boolean;
  marginPercent: number;
  reason: string;
  status: string;
  requestedBy: string | null;
  decidedBy: string | null;
  createdAt: string;
}

export const approvalService = {
  /** Null when there was nothing waiting under this id (already decided). */
  async decide(id: string, approve: boolean, actorEmail: string) {
    return prisma.$transaction(async (tx) => {
      const { count } = await tx.priceApproval.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: approve ? "APPROVED" : "REJECTED",
          decidedEmail: actorEmail,
          decidedAt: new Date(),
        },
      });
      if (count === 0) return null;
      const row = await tx.priceApproval.findUniqueOrThrow({ where: { id } });
      if (approve) {
        await writeTarget(tx, priceTarget.parse(row.payload), row.amountTiyn, actorEmail);
      }
      return row;
    });
  },

  async pendingCount(): Promise<number> {
    if (!(await pricingTablesReady())) return 0;
    return prisma.priceApproval.count({ where: { status: "PENDING" } });
  },

  async list(): Promise<ApprovalRow[]> {
    const [pending, recent] = await Promise.all([
      prisma.priceApproval.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
      }),
      prisma.priceApproval.findMany({
        where: { status: { not: "PENDING" } },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);
    return [...pending, ...recent].map((r) => ({
      id: r.id,
      target: PRICE_TARGET_LABELS[r.target as PriceTarget["target"]] ?? r.target,
      label: r.label,
      amountTiyn: r.amountTiyn,
      floorTiyn: r.floorTiyn,
      belowCost: r.belowCost,
      marginPercent: r.marginPercent,
      reason: r.reason,
      status: r.status,
      requestedBy: r.requestedEmail,
      decidedBy: r.decidedEmail,
      createdAt: r.createdAt.toISOString(),
    }));
  },
};

/** Lines of a quote priced too low without permission, by title. */
export async function lowQuoteItems(quoteId: string): Promise<string[]> {
  if (!(await pricingTablesReady())) return [];
  const items = await prisma.quoteItem.findMany({
    where: { quoteId, productId: { not: null }, amountTiyn: { not: null } },
  });
  const pricing = await loadPricing(items.map((i) => i.productId as string));
  const low: string[] = [];
  for (const item of items) {
    const [productId, amount] = [item.productId as string, item.amountTiyn as number];
    const check = pricing.check(productId, amount);
    if (!check?.belowMargin) continue;
    const target = { target: "QUOTE_ITEM" as const, productId, itemId: item.id };
    if (!(await isAllowed(prisma, target, amount, check.floorTiyn))) low.push(item.title);
  }
  return low;
}

export interface LowPriceRow {
  productTitle: string;
  productSku: string;
  kind: string;
  amountTiyn: number;
  floorTiyn: number;
  marginPercent: number;
  belowCost: boolean;
}

/** Catalog prices that are too low now, e.g. after a supplier raised theirs. */
export async function catalogMargin(): Promise<{
  withCost: number;
  total: number;
  low: LowPriceRow[];
}> {
  const [withCost, total] = await Promise.all([
    prisma.product.findMany({
      where: { supplierPrices: { some: {} } },
      select: { id: true, title: true, sku: true, prices: true },
    }),
    prisma.product.count(),
  ]);
  const pricing = await loadPricing(withCost.map((p) => p.id));
  const low = withCost.flatMap((p) =>
    p.prices.flatMap((price) => {
      const check = price.amount === null ? null : pricing.check(p.id, price.amount);
      if (!check?.belowMargin) return [];
      return [
        {
          productTitle: p.title,
          productSku: p.sku,
          kind: price.kind as string,
          amountTiyn: price.amount as number,
          floorTiyn: check.floorTiyn,
          marginPercent: check.marginPercent,
          belowCost: check.belowCost,
        },
      ];
    })
  );
  low.sort((a, b) => a.marginPercent - b.marginPercent);
  return {
    withCost: withCost.filter((p) => pricing.cost(p.id) !== null).length,
    total,
    low,
  };
}
