"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/security/rbac";
import { ok, toActionError, type ActionResult } from "@/server/actions/action-result";
import { audit } from "@/server/audit";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { enrichCatalog } from "@/lib/catalog-enrichment";
import {
  parsePhrases,
  searchSynonymRepository,
} from "@/server/repositories/search-synonym-repository";
import { invalidateSearchIndex } from "@/server/services/search-service";

/** Saves the synonym list edited as plain text: one group per line, phrases separated by commas. */
export async function saveSearchSynonyms(text: string): Promise<ActionResult<{ groups: number }>> {
  try {
    await requireStaff();
    const groups = String(text)
      .split("\n")
      .map((line) => parsePhrases(line.replace(/;/g, ",")))
      .filter((g) => g.length > 1)
      .slice(0, 500);
    await searchSynonymRepository.replaceAll(groups);
    invalidateSearchIndex();
    await audit({
      action: "UPDATE",
      entity: "SearchSynonym",
      summary: `Синонимы поиска сохранены (${groups.length} групп)`,
    });
    revalidatePath("/admin/search");
    return ok({ groups: groups.length });
  } catch (e) {
    return toActionError(e);
  }
}

/** Recomputes product "Тип" and title-derived filter values (keeps manual values). */
export async function recalculateCatalogTypes(): Promise<
  ActionResult<{ created: number; updated: number; unmatched: number }>
> {
  try {
    await requireStaff();
    const report = await enrichCatalog(prisma, { dryRun: false });
    invalidateSearchIndex();
    await audit({
      action: "UPDATE",
      entity: "Product",
      summary: `Пересчитаны типы и параметры: +${report.valuesCreated}, изменено ${report.valuesUpdated}`,
    });
    revalidatePath("/catalog");
    revalidatePath("/admin/search");
    revalidateTag(CACHE_TAGS.products);
    return ok({
      created: report.valuesCreated,
      updated: report.valuesUpdated,
      unmatched: report.unmatched.length,
    });
  } catch (e) {
    return toActionError(e);
  }
}

export async function resolveReviewFlag(id: string): Promise<ActionResult> {
  try {
    await requireStaff();
    await prisma.productReviewFlag.update({ where: { id }, data: { resolvedAt: new Date() } });
    revalidatePath("/admin/search");
    return ok();
  } catch (e) {
    return toActionError(e);
  }
}
