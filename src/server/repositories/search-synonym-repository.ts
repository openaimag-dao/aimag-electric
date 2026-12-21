import "server-only";

import { prisma } from "@/lib/prisma";
import { tableSelfHeal } from "@/lib/db-self-heal";
import { DEFAULT_SYNONYM_GROUPS } from "@/config/search-synonyms";

/** Same no-migration-history situation as SearchLog: create the table on first use. */
const withTable = tableSelfHeal([
  `CREATE TABLE IF NOT EXISTS "SearchSynonym" (
    "id" TEXT NOT NULL,
    "phrases" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SearchSynonym_pkey" PRIMARY KEY ("id")
  )`,
]);

function isMissingTable(e: unknown) {
  return e instanceof Error && /does not exist/i.test(e.message);
}

export function parsePhrases(line: string): string[] {
  return line
    .split(/[,;\n]/)
    .map((p) => p.trim().replace(/\s+/g, " "))
    .filter((p) => p.length > 0);
}

export const searchSynonymRepository = {
  /** All groups; seeds the defaults the first time so admins start from a working list. */
  async listGroups(): Promise<{ id: string; phrases: string[] }[]> {
    const read = () => prisma.searchSynonym.findMany({ orderBy: { createdAt: "asc" } });
    let rows;
    try {
      rows = await withTable(read);
    } catch (e) {
      if (!isMissingTable(e)) throw e;
      return DEFAULT_SYNONYM_GROUPS.map((g, i) => ({ id: `default-${i}`, phrases: g }));
    }
    if (rows.length === 0) {
      await prisma.searchSynonym.createMany({
        data: DEFAULT_SYNONYM_GROUPS.map((g) => ({ phrases: g.join(", ") })),
      });
      rows = await read();
    }
    return rows.map((r) => ({ id: r.id, phrases: parsePhrases(r.phrases) }));
  },

  /** Replaces the whole list (the admin edits it as one text area, one group per line). */
  async replaceAll(groups: string[][]) {
    await withTable(() =>
      prisma.$transaction([
        prisma.searchSynonym.deleteMany(),
        prisma.searchSynonym.createMany({
          data: groups.filter((g) => g.length > 1).map((g) => ({ phrases: g.join(", ") })),
        }),
      ])
    );
  },
};
