import "server-only";

import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { searchWords } from "@/lib/admin/table-url";

/** Who changed selling prices and stock, when, and from what to what. */

export type Db = Prisma.TransactionClient;
export type HistorySource = "MANUAL" | "BULK" | "IMPORT" | "APPROVAL" | "UNDO";

export interface PriceChange {
  productId: string;
  kind: string;
  oldAmount: number | null;
  newAmount: number | null;
}
export interface StockChange {
  productId: string;
  warehouseId: string;
  oldQuantity: number | null;
  newQuantity: number | null;
}

let ready = false;
let checkedAt = 0;

/**
 * Whether the tables of migration 20261229000000 exist. Without them the site
 * works as before. Ask before opening a transaction: a query to a missing
 * table would break it.
 */
export async function pricingTablesReady(): Promise<boolean> {
  if (ready || Date.now() - checkedAt < 30_000) return ready;
  const [row] = await prisma.$queryRaw<{ ready: boolean }[]>`
    SELECT to_regclass('"PriceHistory"') IS NOT NULL
       AND to_regclass('"PriceApproval"') IS NOT NULL AS ready`;
  checkedAt = Date.now();
  ready = row.ready;
  return ready;
}

/** Call before the transaction, then add the changes inside it. */
export async function openHistory(by: {
  source: HistorySource;
  actorEmail: string | null;
  batchId?: string | null;
}) {
  const on = await pricingTablesReady();
  return {
    async prices(tx: Db, changes: PriceChange[]) {
      const data = changes.filter((c) => c.oldAmount !== c.newAmount).map((c) => ({ ...c, ...by }));
      if (on && data.length > 0) await tx.priceHistory.createMany({ data });
    },
    async stock(tx: Db, changes: StockChange[]) {
      const data = changes
        .filter((c) => c.oldQuantity !== c.newQuantity)
        .map((c) => ({ ...c, ...by }));
      if (on && data.length > 0) await tx.stockHistory.createMany({ data });
    },
  };
}

export type BulkUndo = { restored: number; kept: number } | "missing" | "undone";

/** Brings back the prices of one bulk change, except those changed since. */
export async function undoBulkPrices(batchId: string, actorEmail: string): Promise<BulkUndo> {
  if (!(await pricingTablesReady())) return "missing";
  return prisma.$transaction(async (tx) => {
    const [total, undone] = [
      await tx.priceHistory.count({ where: { batchId, source: "BULK" } }),
      await tx.priceHistory.count({ where: { batchId, source: "UNDO" } }),
    ];
    if (total === 0) return "missing";
    if (undone > 0) return "undone";
    const restored = await tx.$executeRaw`
      WITH back AS (
        UPDATE "Price" p SET amount = h."oldAmount"
        FROM "PriceHistory" h
        WHERE h."batchId" = ${batchId} AND h.source = 'BULK'
          AND p."productId" = h."productId" AND p.kind::text = h.kind
          AND p.amount = h."newAmount"
        RETURNING h."productId", h.kind, h."newAmount", h."oldAmount"
      )
      INSERT INTO "PriceHistory"
        ("productId", kind, "oldAmount", "newAmount", source, "batchId", "actorEmail", "createdAt")
      SELECT "productId", kind, "newAmount", "oldAmount", 'UNDO', ${batchId}, ${actorEmail},
             now() AT TIME ZONE 'utc'
      FROM back`;
    return { restored, kept: total - restored };
  });
}

export interface HistoryRow {
  id: string;
  productTitle: string;
  productSku: string;
  /** Price kind or warehouse name. */
  what: string;
  before: number | null;
  after: number | null;
  source: string;
  actor: string | null;
  createdAt: string;
}

export interface BulkRun {
  batchId: string;
  actor: string | null;
  createdAt: string;
  count: number;
  undone: boolean;
}

export const priceHistoryRepository = {
  /** Null = the tables aren't there yet. */
  async page(
    view: "prices" | "stock",
    { q, page, pageSize }: { q: string; page: number; pageSize: number }
  ): Promise<{ rows: HistoryRow[]; total: number } | null> {
    if (!(await pricingTablesReady())) return null;
    const words = searchWords(q);
    const matching =
      words.length === 0
        ? null
        : await prisma.product.findMany({
            where: {
              AND: words.map((w) => ({
                OR: [
                  { title: { contains: w, mode: "insensitive" as const } },
                  { sku: { contains: w, mode: "insensitive" as const } },
                ],
              })),
            },
            select: { id: true },
          });
    const where = matching ? { productId: { in: matching.map((p) => p.id) } } : {};
    const args = {
      where,
      orderBy: { id: "desc" as const },
      skip: (page - 1) * pageSize,
      take: pageSize,
    };

    const [changes, total] =
      view === "prices"
        ? await Promise.all([
            prisma.priceHistory
              .findMany(args)
              .then((rows) =>
                rows.map((r) => ({ ...r, what: r.kind, before: r.oldAmount, after: r.newAmount }))
              ),
            prisma.priceHistory.count({ where }),
          ])
        : await Promise.all([
            prisma.stockHistory.findMany(args).then((rows) =>
              rows.map((r) => ({
                ...r,
                what: r.warehouseId,
                before: r.oldQuantity,
                after: r.newQuantity,
              }))
            ),
            prisma.stockHistory.count({ where }),
          ]);

    const [products, warehouses] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: [...new Set(changes.map((c) => c.productId))] } },
        select: { id: true, title: true, sku: true },
      }),
      view === "stock" ? prisma.warehouse.findMany({ select: { id: true, name: true } }) : [],
    ]);
    const product = new Map(products.map((p) => [p.id, p]));
    const warehouse = new Map(warehouses.map((w) => [w.id, w.name]));
    const rows = changes.map((c) => ({
      id: String(c.id),
      productTitle: product.get(c.productId)?.title ?? "Удалённый товар",
      productSku: product.get(c.productId)?.sku ?? "—",
      what: warehouse.get(c.what) ?? c.what,
      before: c.before,
      after: c.after,
      source: c.source,
      actor: c.actorEmail,
      createdAt: c.createdAt.toISOString(),
    }));
    return { rows, total };
  },

  async bulkRuns(take = 10): Promise<BulkRun[]> {
    if (!(await pricingTablesReady())) return [];
    const runs = await prisma.priceHistory.groupBy({
      by: ["batchId", "actorEmail"],
      where: { source: "BULK", batchId: { not: null } },
      _count: true,
      _min: { createdAt: true },
      orderBy: { _min: { createdAt: "desc" } },
      take,
    });
    const undone = await prisma.priceHistory.findMany({
      where: { source: "UNDO", batchId: { in: runs.map((r) => r.batchId as string) } },
      distinct: ["batchId"],
      select: { batchId: true },
    });
    const isUndone = new Set(undone.map((u) => u.batchId));
    return runs.map((r) => ({
      batchId: r.batchId as string,
      actor: r.actorEmail,
      createdAt: (r._min.createdAt as Date).toISOString(),
      count: r._count,
      undone: isUndone.has(r.batchId),
    }));
  },
};
