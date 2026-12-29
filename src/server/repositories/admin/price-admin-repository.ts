import "server-only";

import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { searchWords } from "@/lib/admin/table-url";
import { openHistory, pricingTablesReady } from "@/server/services/price-history";
import { loadPricing } from "@/server/services/pricing-service";

const include = {
  product: { select: { id: true, title: true, sku: true, unit: true } },
} satisfies Prisma.PriceInclude;

export const priceAdminRepository = {
  list() {
    return prisma.price.findMany({
      orderBy: { validFrom: "desc" },
      include,
    });
  },
  /** One page, searched by product title/SKU (every word must match). */
  async listPage({ q, page, pageSize }: { q: string; page: number; pageSize: number }) {
    const where: Prisma.PriceWhereInput = {
      AND: searchWords(q).map((w) => ({
        product: {
          OR: [
            { title: { contains: w, mode: "insensitive" } },
            { sku: { contains: w, mode: "insensitive" } },
          ],
        },
      })),
    };
    const [rows, total] = await Promise.all([
      prisma.price.findMany({
        where,
        orderBy: [{ validFrom: "desc" }, { id: "asc" }],
        include,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.price.count({ where }),
    ]);
    return { rows, total };
  },
  byId(id: string) {
    return prisma.price.findUnique({ where: { id }, include });
  },
  async create(data: Prisma.PriceUncheckedCreateInput, actorEmail: string) {
    const history = await openHistory({ source: "MANUAL", actorEmail });
    return prisma.$transaction(async (tx) => {
      const price = await tx.price.create({ data });
      const { productId, kind, amount } = price;
      await history.prices(tx, [{ productId, kind, oldAmount: null, newAmount: amount }]);
      return price;
    });
  },
  async update(id: string, data: Prisma.PriceUncheckedUpdateInput, actorEmail: string) {
    const history = await openHistory({ source: "MANUAL", actorEmail });
    return prisma.$transaction(async (tx) => {
      const before = await tx.price.findUniqueOrThrow({ where: { id } });
      const after = await tx.price.update({ where: { id }, data });
      const { productId, kind } = after;
      const samePlace = before.productId === productId && before.kind === kind;
      await history.prices(tx, [
        // Moved to another product or kind: the old place has no price any more.
        ...(samePlace
          ? []
          : [
              {
                productId: before.productId,
                kind: before.kind,
                oldAmount: before.amount,
                newAmount: null,
              },
            ]),
        {
          productId,
          kind,
          oldAmount: samePlace ? before.amount : null,
          newAmount: after.amount,
        },
      ]);
      return after;
    });
  },
  async remove(id: string, actorEmail: string) {
    const history = await openHistory({ source: "MANUAL", actorEmail });
    return prisma.$transaction(async (tx) => {
      const price = await tx.price.delete({ where: { id } });
      const { productId, kind, amount } = price;
      await history.prices(tx, [{ productId, kind, oldAmount: amount, newAmount: null }]);
      return price;
    });
  },

  /**
   * Multiplies the BASE price of every selected product by (1 + percent/100).
   * Products with no BASE row, or a null ("по запросу") amount, are left
   * untouched — there's nothing to scale. A decrease that would go below the
   * lowest allowed price skips that product; `skipped` lists their SKUs.
   * The whole change can be undone by its batchId (services/price-history.ts).
   */
  async bulkAdjustBasePrice(
    productIds: string[],
    percent: number,
    actorEmail: string
  ): Promise<{ count: number; skipped: string[]; batchId: string }> {
    const batchId = crypto.randomUUID();
    const history = await openHistory({ source: "BULK", actorEmail, batchId });
    const guarded = percent < 0 && (await pricingTablesReady());
    return prisma.$transaction(
      async (tx) => {
        const prices = await tx.$queryRaw<
          { id: string; productId: string; amount: number; sku: string }[]
        >`
          SELECT p.id, p."productId", p.amount, pr.sku
          FROM "Price" p JOIN "Product" pr ON pr.id = p."productId"
          WHERE p.kind = 'BASE' AND p.amount IS NOT NULL
            AND p."productId" IN (${Prisma.join(productIds)})
          ORDER BY p.id FOR UPDATE OF p`;
        const pricing = guarded
          ? await loadPricing(
              prices.map((p) => p.productId),
              tx
            )
          : null;
        const wanted = prices
          .map((p) => ({ ...p, next: Math.round(p.amount * (1 + percent / 100)) }))
          .filter((p) => p.next !== p.amount);
        const tooLow = (p: (typeof wanted)[number]) =>
          pricing?.check(p.productId, p.next)?.belowMargin ?? false;
        const changed = wanted.filter((p) => !tooLow(p));

        if (changed.length > 0) {
          await tx.$executeRaw`
            UPDATE "Price" p SET amount = v.amount
            FROM unnest(${changed.map((p) => p.id)}::text[], ${changed.map((p) => p.next)}::int[])
              AS v(id, amount)
            WHERE p.id = v.id`;
          await history.prices(
            tx,
            changed.map((p) => ({
              productId: p.productId,
              kind: "BASE",
              oldAmount: p.amount,
              newAmount: p.next,
            }))
          );
        }
        return { count: changed.length, skipped: wanted.filter(tooLow).map((p) => p.sku), batchId };
      },
      { maxWait: 15_000, timeout: 30_000 }
    );
  },
};

export type PriceAdminRow = Prisma.PriceGetPayload<{ include: typeof include }>;
