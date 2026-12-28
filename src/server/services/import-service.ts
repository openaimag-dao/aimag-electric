import "server-only";

import { Prisma, type PriceKind, type ProductBadge } from "@prisma/client";

import { coerceAttributeValue } from "@/lib/attributes";
import { rowKey } from "@/lib/import/validators";
import { logger } from "@/lib/logger";
import { tengeToTiyn } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import type {
  ImportIssue,
  ImportKind,
  ImportRunView,
  PreparedRow,
  UndoResult,
} from "@/types/import";

/**
 * Writes import rows and can undo them.
 *
 * Every write goes through a Change — the fields that differ, before and
 * after — saved in the same transaction as the data itself. So an import
 * interrupted at any point leaves complete rows only, each of them in the
 * journal. Cells missing from the file never touch existing values.
 */

type Tx = Prisma.TransactionClient;
type Fields = Record<string, Prisma.InputJsonValue | null>;
type Entity =
  | "Category"
  | "Brand"
  | "Product"
  | "Price"
  | "Stock"
  | "AttributeValue"
  /** The product's whole photo list; recordId is the product. */
  | "ProductImages";

interface Change {
  entity: Entity;
  recordId: string;
  label: string;
  before: Fields | null;
  after: Fields;
}

interface Delegate {
  findMany(args: { where: { id: { in: string[] } } }): Promise<Record<string, unknown>[]>;
  create(args: { data: Fields }): Promise<{ id: string }>;
  update(args: { where: { id: string }; data: Fields }): Promise<unknown>;
  delete(args: { where: { id: string } }): Promise<unknown>;
}

const TX_OPTIONS = { maxWait: 15_000, timeout: 30_000 };
const CHUNK = 25;
const UNDO_PAGE = 200;

function delegate(tx: Tx, entity: Exclude<Entity, "ProductImages">): Delegate {
  const map = {
    Category: tx.category,
    Brand: tx.brand,
    Product: tx.product,
    Price: tx.price,
    Stock: tx.stock,
    AttributeValue: tx.attributeValue,
  };
  return map[entity] as unknown as Delegate;
}

/** Same value? Key order matters not: JSONB doesn't keep it. */
function same(a: unknown, b: unknown): boolean {
  const canon = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(canon)
      : v && typeof v === "object"
        ? Object.entries(v)
            .sort(([x], [y]) => (x < y ? -1 : 1))
            .map(([k, x]) => [k, canon(x)])
        : (v ?? null);
  return JSON.stringify(canon(a)) === JSON.stringify(canon(b));
}

function pick(record: Record<string, unknown>, keys: string[]): Fields {
  return Object.fromEntries(keys.map((k) => [k, (record[k] ?? null) as Fields[string]]));
}

/** Leaves out what the file didn't give (null, undefined, an empty cell). */
function given(fields: Record<string, unknown>): Fields {
  return Object.fromEntries(
    Object.entries(fields).filter(([, v]) => v !== null && v !== undefined && v !== "")
  ) as Fields;
}

/** Collects the changes of one row while making them. */
class RowWriter {
  readonly changes: Change[] = [];
  constructor(
    private tx: Tx,
    private label: string
  ) {}

  /** Updates only the fields that differ; creates when there is no record. */
  async save(
    entity: Exclude<Entity, "ProductImages">,
    current: { id: string } | null | undefined,
    wanted: Fields,
    onCreate: Fields = {}
  ): Promise<string> {
    if (!current) {
      const data = { ...onCreate, ...wanted };
      const { id } = await delegate(this.tx, entity).create({ data });
      this.changes.push({ entity, recordId: id, label: this.label, before: null, after: data });
      return id;
    }
    const record = current as unknown as Record<string, unknown>;
    const changed = Object.keys(wanted).filter((k) => !same(record[k], wanted[k]));
    if (changed.length > 0) {
      const after = pick(wanted, changed);
      await delegate(this.tx, entity).update({ where: { id: current.id }, data: after });
      this.changes.push({
        entity,
        recordId: current.id,
        label: this.label,
        before: pick(record, changed),
        after,
      });
    }
    return current.id;
  }

  async saveImages(productId: string, current: Image[], wanted: Image[]) {
    // Compared by address: a photo's caption alone is no reason to rewrite the list.
    if (
      same(
        current.map((i) => i.url),
        wanted.map((i) => i.url)
      )
    )
      return;
    await writeImages(this.tx, productId, wanted);
    this.changes.push({
      entity: "ProductImages",
      recordId: productId,
      label: this.label,
      before: { images: current as unknown as Prisma.InputJsonValue },
      after: { images: wanted as unknown as Prisma.InputJsonValue },
    });
  }
}

interface Image {
  url: string | null;
  alt: string | null;
  order: number;
}
const imageFields = ({ url, alt, order }: Image): Image => ({ url, alt, order });

async function writeImages(tx: Tx, productId: string, images: Image[]) {
  await tx.productImage.deleteMany({ where: { productId } });
  if (images.length > 0) {
    await tx.productImage.createMany({ data: images.map((i) => ({ ...i, productId })) });
  }
}

/** Thrown for a row that can't be written; the message is shown to staff. */
class RowError extends Error {}

type WriteRow = (row: PreparedRow, w: RowWriter) => Promise<void>;
/** Loads what a group of rows needs, inside their transaction. */
type Writer = (tx: Tx, rows: PreparedRow[]) => Promise<WriteRow>;

const text = (row: PreparedRow, key: string) => String(row.data[key] ?? "").trim();
const texts = (rows: PreparedRow[], key: string) => rows.map((r) => text(r, key));

const writers: Record<ImportKind, Writer> = {
  async categories(tx, rows) {
    const found = await tx.category.findMany({ where: { slug: { in: texts(rows, "slug") } } });
    const bySlug = new Map(found.map((c) => [c.slug, c]));
    return async (row, w) => {
      const d = row.data;
      const slug = text(row, "slug");
      const { title, description, spec, icon, order } = d;
      const fields = given({ title, description, spec, icon, order });
      await w.save("Category", bySlug.get(slug), fields, { slug });
    };
  },

  async brands(tx, rows) {
    const found = await tx.brand.findMany({ where: { slug: { in: texts(rows, "slug") } } });
    const bySlug = new Map(found.map((b) => [b.slug, b]));
    return async (row, w) => {
      const slug = text(row, "slug");
      const { name, origin } = row.data;
      await w.save("Brand", bySlug.get(slug), given({ name, origin }), { slug });
    };
  },

  async products(tx, rows) {
    const warehouse = await tx.warehouse.findFirst({ orderBy: { code: "asc" } });
    const [categories, brands, attributes, found] = [
      await tx.category.findMany({ where: { slug: { in: texts(rows, "categorySlug") } } }),
      await tx.brand.findMany({ where: { slug: { in: texts(rows, "brandSlug") } } }),
      await tx.attribute.findMany({ select: { id: true, key: true, type: true } }),
      await tx.product.findMany({
        where: { sku: { in: texts(rows, "sku") } },
        include: {
          prices: { where: { kind: "BASE" } },
          stock: { where: { warehouseId: warehouse?.id ?? "" } },
          images: { orderBy: { order: "asc" } },
          values: true,
        },
      }),
    ];
    const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
    const brandId = new Map(brands.map((b) => [b.slug, b.id]));
    const attribute = new Map(attributes.map((a) => [a.key.toLowerCase(), a]));
    const bySku = new Map(found.map((p) => [p.sku, p]));

    return async (row, w) => {
      const d = row.data;
      const sku = text(row, "sku");
      const current = bySku.get(sku);
      const category = categoryId.get(text(row, "categorySlug"));
      const brand = brandId.get(text(row, "brandSlug"));
      if (!category || !brand) throw new RowError("Категория или производитель не найдены");

      const { title, slug, description, unit, popularity, warranty, leadTime, published } = d;
      const productId = await w.save(
        "Product",
        current,
        given({
          ...{ title, slug, description, unit, popularity, warranty, leadTime, published },
          badge: d.badge as ProductBadge | null,
          categoryId: category,
          brandId: brand,
        }),
        { sku, slug: sku.toLowerCase(), published: true }
      );

      if (typeof d.price === "number") {
        const amount = tengeToTiyn(d.price);
        const onCreate = { productId, kind: "BASE", minQty: 1 };
        await w.save("Price", current?.prices[0], { amount }, onCreate);
      }
      if (typeof d.stock === "number" && warehouse) {
        const onCreate = { productId, warehouseId: warehouse.id };
        await w.save("Stock", current?.stock[0], { quantity: d.stock }, onCreate);
      }

      const urls = (d.imageUrls as string[] | undefined) ?? [];
      if (urls.length > 0) {
        const wanted = urls.map((url, order) => ({ url, alt: String(title), order }));
        await w.saveImages(productId, (current?.images ?? []).map(imageFields), wanted);
      }

      for (const [column, raw] of Object.entries(d)) {
        if (!column.startsWith("attr:") || !String(raw ?? "").trim()) continue;
        const def = attribute.get(column.slice("attr:".length).toLowerCase());
        const value = def && coerceAttributeValue(def.type, String(raw));
        if (!def || !value) continue; // the preview has already warned about it
        const existing = current?.values.find((v) => v.attributeId === def.id);
        await w.save("AttributeValue", existing, value, { productId, attributeId: def.id });
      }
    };
  },

  async prices(tx, rows) {
    const found = await tx.product.findMany({
      where: { sku: { in: texts(rows, "sku") } },
      select: { id: true, sku: true, prices: true },
    });
    const bySku = new Map(found.map((p) => [p.sku, p]));
    return async (row, w) => {
      const product = bySku.get(text(row, "sku"));
      if (!product) throw new RowError("Товар не найден");
      const kind = row.data.kind as PriceKind;
      const price = row.data.price as number | null;
      const fields = given({ minQty: row.data.minQty });
      fields.amount = price === null ? null : tengeToTiyn(price);
      const current = product.prices.find((p) => p.kind === kind);
      await w.save("Price", current, fields, { productId: product.id, kind, minQty: 1 });
    };
  },

  async stock(tx, rows) {
    const [products, warehouses] = [
      await tx.product.findMany({
        where: { sku: { in: texts(rows, "sku") } },
        select: { id: true, sku: true, stock: true },
      }),
      await tx.warehouse.findMany({ select: { id: true, code: true } }),
    ];
    const bySku = new Map(products.map((p) => [p.sku, p]));
    const byCode = new Map(warehouses.map((w) => [w.code, w.id]));
    return async (row, w) => {
      const product = bySku.get(text(row, "sku"));
      const warehouseId = byCode.get(text(row, "warehouseCode"));
      if (!product || !warehouseId) throw new RowError("Товар или склад не найден");
      const current = product.stock.find((s) => s.warehouseId === warehouseId);
      const onCreate = { productId: product.id, warehouseId };
      await w.save("Stock", current, { quantity: Number(row.data.quantity) }, onCreate);
    };
  },
};

/** Writes a group of rows as one transaction: all of them or none. */
function writeGroup(kind: ImportKind, rows: PreparedRow[], runId: string | null) {
  return prisma.$transaction(async (tx) => {
    const writeRow = await writers[kind](tx, rows);
    const journal: Prisma.ImportChangeCreateManyInput[] = [];
    const done = { created: 0, updated: 0, unchanged: 0 };
    for (const row of rows) {
      const w = new RowWriter(tx, String(row.data.sku ?? row.data.slug ?? ""));
      await writeRow(row, w);
      const [first] = w.changes;
      const isNew =
        first?.before === null && ["Product", "Category", "Brand"].includes(first.entity);
      done[isNew ? "created" : first ? "updated" : "unchanged"]++;
      if (!runId) continue;
      for (const c of w.changes) {
        journal.push({ ...c, runId, row: row.row, before: c.before ?? Prisma.DbNull });
      }
    }
    if (runId) {
      if (journal.length > 0) await tx.importChange.createMany({ data: journal });
      // Fails, rolling the group back, if the import has been undone meanwhile.
      await tx.importRun.update({
        where: { id: runId, status: "RUNNING" },
        data: {
          created: { increment: done.created },
          updated: { increment: done.updated },
          unchanged: { increment: done.unchanged },
        },
      });
    }
    return done;
  }, TX_OPTIONS);
}

export interface BatchResult {
  created: number;
  updated: number;
  unchanged: number;
  failed: number;
  errors: ImportIssue[];
}

function isMissingTable(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2021";
}

export const importService = {
  /** Opens a journal entry. Null = the journal table isn't there yet: no undo. */
  async start(input: {
    kind: ImportKind;
    fileName: string;
    totalRows: number;
    actor: { id: string; email: string };
  }): Promise<string | null> {
    const { actor, ...data } = input;
    try {
      const run = await prisma.importRun.create({
        data: { ...data, actorId: actor.id, actorEmail: actor.email },
      });
      return run.id;
    } catch (e) {
      if (!isMissingTable(e)) throw e;
      logger.warn("import.journal_missing");
      return null;
    }
  },

  /** A batch may only be added to the caller's own unfinished import of the same kind. */
  async canAppend(runId: string, kind: ImportKind, actorId: string): Promise<boolean> {
    const run = await prisma.importRun.findUnique({ where: { id: runId } });
    return run?.status === "RUNNING" && run.kind === kind && run.actorId === actorId;
  },

  async writeRows(
    kind: ImportKind,
    rows: PreparedRow[],
    runId: string | null
  ): Promise<BatchResult> {
    // The last row about a record wins, as the preview says.
    const unique = [...new Map(rows.map((r) => [rowKey(kind, r), r])).values()];
    const total: BatchResult = { created: 0, updated: 0, unchanged: 0, failed: 0, errors: [] };
    const add = (d: { created: number; updated: number; unchanged: number }) => {
      total.created += d.created;
      total.updated += d.updated;
      total.unchanged += d.unchanged;
    };

    for (let i = 0; i < unique.length; i += CHUNK) {
      const group = unique.slice(i, i + CHUNK);
      try {
        add(await writeGroup(kind, group, runId));
      } catch {
        // One bad row rolled the group back: write them one by one to keep the rest.
        for (const row of group) {
          try {
            add(await writeGroup(kind, [row], runId));
          } catch (e) {
            const message = e instanceof RowError ? e.message : "Не удалось записать строку";
            logger.error("import.row_failed", { kind, row: row.row, error: String(e) });
            total.failed++;
            total.errors.push({ row: row.row, level: "error", message });
          }
        }
      }
    }
    return total;
  },

  async noteProblems(runId: string, skipped: number, failed: number) {
    if (skipped + failed === 0) return;
    await prisma.importRun.update({
      where: { id: runId },
      data: { skipped: { increment: skipped }, failed: { increment: failed } },
    });
  },

  async finish(runId: string, actorId: string) {
    const { count } = await prisma.importRun.updateMany({
      where: { id: runId, actorId, status: "RUNNING" },
      data: { status: "DONE", finishedAt: new Date() },
    });
    return count > 0 ? prisma.importRun.findUnique({ where: { id: runId } }) : null;
  },

  /** Recent imports, newest first. Null = the journal table isn't there yet. */
  async recent(take = 20): Promise<ImportRunView[] | null> {
    try {
      const runs = await prisma.importRun.findMany({ orderBy: { createdAt: "desc" }, take });
      return runs.map((r) => ({
        id: r.id,
        kind: r.kind as ImportKind,
        fileName: r.fileName,
        status: r.status as ImportRunView["status"],
        created: r.created,
        updated: r.updated,
        failed: r.failed,
        actor: r.actorEmail,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (e) {
      if (isMissingTable(e)) return null;
      throw e;
    }
  },

  /**
   * Undoes the next page of an import, newest change first. Safe to repeat:
   * what is already back is skipped. A record that someone changed after the
   * import is left alone and reported.
   */
  async undoPage(runId: string, cursor: string | null): Promise<UndoResult> {
    return prisma.$transaction(async (tx) => {
      // Stops batches that would arrive while the import is being undone.
      await tx.importRun.updateMany({
        where: { id: runId, status: "RUNNING" },
        data: { status: "DONE", finishedAt: new Date() },
      });
      const page = await tx.importChange.findMany({
        where: { runId, ...(cursor ? { id: { lt: BigInt(cursor) } } : {}) },
        orderBy: { id: "desc" },
        take: UNDO_PAGE,
      });
      const result: UndoResult = {
        restored: 0,
        hidden: 0,
        conflicts: [],
        nextCursor: page.length === UNDO_PAGE ? String(page[page.length - 1].id) : null,
      };
      const state = await loadState(tx, page as { entity: Entity; recordId: string }[]);

      for (const row of page) {
        const change = row as unknown as Change;
        const key = `${change.entity}:${change.recordId}`;
        const current = state.get(key);
        const outcome = await undoChange(tx, change, current);
        if (outcome === "conflict") result.conflicts.push(change.label);
        if (outcome === "hidden") result.hidden++;
        if (outcome === "restored") result.restored++;
        // The same record can appear again further down (a repeated SKU).
        if (outcome === "restored") {
          if (change.before) state.set(key, { ...current, ...change.before });
          else state.delete(key);
        }
      }
      result.conflicts = [...new Set(result.conflicts)];
      return result;
    }, TX_OPTIONS);
  },

  async markUndone(runId: string, by: string) {
    return prisma.importRun.update({
      where: { id: runId },
      data: { status: "UNDONE", undoneAt: new Date(), undoneBy: by },
    });
  },

  /** Whether the tables of migration 20261228100000 exist (for /admin). */
  async tablesReady(): Promise<boolean> {
    try {
      const [row] = await prisma.$queryRaw<{ ready: boolean }[]>`
        SELECT to_regclass('"ImportChange"') IS NOT NULL
           AND to_regclass('"FormSubmission"') IS NOT NULL AS ready`;
      return row.ready;
    } catch {
      return false;
    }
  },

  find(runId: string) {
    return prisma.importRun.findUnique({ where: { id: runId } });
  },
};

async function loadState(tx: Tx, changes: { entity: Entity; recordId: string }[]) {
  const state = new Map<string, Record<string, unknown>>();
  const entities = [...new Set(changes.map((c) => c.entity))];
  for (const entity of entities) {
    const ids = [...new Set(changes.filter((c) => c.entity === entity).map((c) => c.recordId))];
    if (entity === "ProductImages") {
      const products = await tx.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, images: { orderBy: { order: "asc" } } },
      });
      for (const p of products) {
        state.set(`${entity}:${p.id}`, { images: p.images.map(imageFields) });
      }
    } else {
      for (const r of await delegate(tx, entity).findMany({ where: { id: { in: ids } } })) {
        state.set(`${entity}:${r.id}`, r);
      }
    }
  }
  return state;
}

async function undoChange(
  tx: Tx,
  { entity, recordId, before, after }: Change,
  current: Record<string, unknown> | undefined
): Promise<"restored" | "hidden" | "nothing" | "conflict"> {
  const keys = Object.keys(after);
  if (!before) {
    if (!current) return "nothing";
    if (entity === "Product") {
      // A product may already be in someone's quote or order, so it is
      // hidden, never deleted.
      if (current.published === false) return "nothing";
      if (!same(pick(current, keys), after)) return "conflict";
      await tx.product.update({ where: { id: recordId }, data: { published: false } });
      return "hidden";
    }
    if (!same(pick(current, keys), after)) return "conflict";
    if (entity === "Category" || entity === "Brand") {
      const where = entity === "Category" ? { categoryId: recordId } : { brandId: recordId };
      if ((await tx.product.count({ where })) > 0) return "conflict";
    }
    await delegate(tx, entity as Exclude<Entity, "ProductImages">).delete({
      where: { id: recordId },
    });
    return "restored";
  }

  if (!current) return "conflict";
  if (same(pick(current, keys), before)) return "nothing";
  if (!same(pick(current, keys), after)) return "conflict";
  if (entity === "ProductImages") {
    await writeImages(tx, recordId, before.images as unknown as Image[]);
  } else {
    await delegate(tx, entity).update({ where: { id: recordId }, data: before });
  }
  return "restored";
}
