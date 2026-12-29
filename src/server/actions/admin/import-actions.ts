"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { importRepository } from "@/server/repositories/admin/import-repository";
import { buildPreview, type ImportContext } from "@/lib/import/validators";
import type { ImportKind, ImportResult, ImportRunView, UndoResult } from "@/types/import";
import { importService } from "@/server/services/import-service";
import { requireStaff } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { fail, ok, type ActionResult } from "@/server/actions/action-result";
import { IMPORT_COLUMNS } from "@/config/import-columns";
import { MAX_IMPORT_ROWS, IMPORT_BATCH_ROWS } from "@/lib/import/limits";
import { logger } from "@/lib/logger";

/** Build the reference context (also exposed for client-side preview). */
async function loadContext(): Promise<ImportContext> {
  const { categories, brands, products, warehouses, attributes, suppliers } =
    await importRepository.loadContext();
  return {
    categorySlugs: new Set(categories.map((c) => c.slug)),
    categoryTitleToSlug: new Map(categories.map((c) => [c.title.toLowerCase(), c.slug])),
    brandSlugs: new Set(brands.map((b) => b.slug)),
    brandNameToSlug: new Map(brands.map((b) => [b.name.toLowerCase(), b.slug])),
    productSkus: new Set(products.map((p) => p.sku)),
    warehouseCodes: new Set(warehouses.map((w) => w.code)),
    warehouseNameToCode: new Map(warehouses.map((w) => [w.name.toLowerCase(), w.code])),
    supplierNames: new Set(suppliers.map((s) => s.name.toLowerCase())),
    attributesByLowerKey: new Map(attributes.map((a) => [a.key.toLowerCase(), a])),
  };
}

/** Serialize the context Sets/Maps so the client can validate without a DB. */
export async function getImportContext() {
  await requireStaff();
  const { categories, brands, products, warehouses, attributes, suppliers } =
    await importRepository.loadContext();
  return { categories, brands, products, warehouses, attributes, suppliers };
}

function isKind(kind: unknown): kind is ImportKind {
  return typeof kind === "string" && Object.hasOwn(IMPORT_COLUMNS, kind);
}

/** Costs decide which prices are allowed, so only an administrator sets them. */
function mayImport(kind: ImportKind, role: string): boolean {
  return kind !== "costs" || role === "ADMIN";
}
const COSTS_REFUSED = "Закупочные цены загружает только администратор";

/** Refresh public + admin views affected by an import. */
function revalidateCatalog() {
  for (const path of ["/", "/catalog", "/admin"]) revalidatePath(path);
  for (const section of [
    "products",
    "categories",
    "brands",
    "prices",
    "warehouses",
    "import",
    "procurement",
    "margin",
    "history",
  ]) {
    revalidatePath(`/admin/${section}`);
  }
  revalidateTag(CACHE_TAGS.products);
  revalidateTag(CACHE_TAGS.categories);
  revalidateTag(CACHE_TAGS.brands);
}

/**
 * Opens an import: the rows follow in batches through applyImport, so a big
 * file doesn't depend on one long request. runId is null while the journal
 * table is missing — the import works, but can't be undone.
 */
export async function startImport(
  kind: ImportKind,
  fileName: string,
  totalRows: number
): Promise<ActionResult<{ runId: string | null }>> {
  const actor = await requireStaff();
  if (!isKind(kind)) return fail("Неизвестный тип импорта");
  if (!mayImport(kind, actor.role)) return fail(COSTS_REFUSED);
  if (!Number.isInteger(totalRows) || totalRows < 1 || totalRows > MAX_IMPORT_ROWS) {
    return fail(`За один импорт — от 1 до ${MAX_IMPORT_ROWS} строк`);
  }
  const name = String(fileName).slice(0, 200);
  const runId = await importService.start({ kind, fileName: name, totalRows, actor });
  await audit({
    action: "IMPORT",
    entity: kind,
    entityId: runId ?? undefined,
    summary: `Импорт «${name}» начат: ${totalRows} строк`,
    meta: { fileName: name, totalRows, undoable: runId !== null },
  });
  return ok({ runId });
}

/**
 * Apply one batch. Re-validates server-side from the raw rows (never trusts
 * client-prepared data). `rowOffset` is only for row numbers in messages.
 */
export async function applyImport(
  kind: ImportKind,
  rawRows: Record<string, string>[],
  runId: string | null,
  rowOffset: number
): Promise<ImportResult> {
  const actor = await requireStaff();
  const refused = (message: string): ImportResult => ({
    ok: false,
    created: 0,
    updated: 0,
    unchanged: 0,
    skipped: 0,
    failed: 0,
    errors: [],
    message,
  });
  if (!isKind(kind)) return refused("Неизвестный тип импорта");
  if (!mayImport(kind, actor.role)) return refused(COSTS_REFUSED);
  if (!Array.isArray(rawRows) || rawRows.length > IMPORT_BATCH_ROWS) {
    return refused("Слишком большая часть файла");
  }
  if (runId && !(await importService.canAppend(runId, kind, actor.id))) {
    return refused("Этот импорт уже завершён или отменён");
  }

  const preview = buildPreview(kind, rawRows, [], "", await loadContext(), Number(rowOffset) || 0);
  const written = await importService.writeRows(
    kind,
    preview.rows.filter((r) => r.action !== "skip"),
    runId,
    actor.email
  );
  const { skip } = preview.counts;
  if (runId) await importService.noteProblems(runId, skip, written.failed);
  revalidateCatalog();

  const invalid = preview.rows.flatMap((r) => r.issues.filter((i) => i.level === "error"));
  return {
    ...written,
    ok: written.failed === 0,
    skipped: skip,
    errors: [...invalid, ...written.errors],
  };
}

export async function finishImport(runId: string): Promise<ActionResult> {
  const actor = await requireStaff();
  const run = await importService.finish(runId, actor.id);
  if (!run) return fail("Импорт не найден или уже завершён");
  const { created, updated, unchanged, skipped, failed, fileName } = run;
  await audit({
    action: "IMPORT",
    entity: run.kind,
    entityId: runId,
    summary: `Импорт «${fileName}»: создано ${created}, обновлено ${updated}, ошибок ${failed}`,
    meta: { fileName, created, updated, unchanged, skipped, failed },
  });
  revalidatePath("/admin/import");
  return ok();
}

/** Null = the journal table hasn't been created yet, undo is unavailable. */
export async function listImports(): Promise<ImportRunView[] | null> {
  await requireStaff();
  return importService.recent();
}

/** Undoes one page of changes; the client repeats until nextCursor is null. */
export async function undoImport(
  runId: string,
  cursor: string | null
): Promise<ActionResult<UndoResult>> {
  const actor = await requireStaff();
  const run = await importService.find(runId);
  if (!run) return fail("Импорт не найден");
  if (!mayImport(run.kind as ImportKind, actor.role)) return fail(COSTS_REFUSED);
  if (run.status === "UNDONE") return fail("Этот импорт уже отменён");
  if (cursor !== null && !/^\d{1,18}$/.test(cursor)) return fail("Некорректный запрос");

  try {
    const page = await importService.undoPage(runId, cursor, actor.email);
    if (page.nextCursor === null) {
      await importService.markUndone(runId, actor.email);
      await audit({
        action: "IMPORT",
        entity: run.kind,
        entityId: runId,
        summary: `Импорт «${run.fileName}» отменён`,
        meta: { fileName: run.fileName, result: "undone" },
      });
    }
    revalidateCatalog();
    return ok(page);
  } catch (e) {
    logger.error("import.undo_failed", { runId, error: String(e) });
    return fail("Отмена прервалась. Нажмите «Отменить» ещё раз — она продолжится.");
  }
}
