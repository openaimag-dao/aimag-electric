import "server-only";

import { Prisma } from "@prisma/client";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { bucketOf, type PageGroup, type Vital, type VitalCount } from "@/lib/web-vitals";

/** Google's own reports cover 28 days. */
export const VITALS_DAYS = 28;
const KEEP_DAYS = 90;
/** Without the table, or with a sick database, measurements are dropped for a while. */
const PAUSE_MS = 5 * 60_000;
let pausedUntil = 0;

export const webVitalsService = {
  async record(
    page: PageGroup,
    device: "phone" | "desktop",
    values: Partial<Record<Vital, number>>
  ) {
    if (Date.now() < pausedUntil) return;
    const rows = (Object.entries(values) as [Vital, number][])
      // One order for everybody: two visits at once must not lock each other.
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([metric, value]) =>
          Prisma.sql`(CURRENT_DATE, ${page}, ${device}, ${metric}, ${bucketOf(metric, value)}::int, 1)`
      );
    if (rows.length === 0) return;
    try {
      await prisma.$executeRaw`
        INSERT INTO "WebVitalCount" ("day", "page", "device", "metric", "bucket", "count")
        VALUES ${Prisma.join(rows)}
        ON CONFLICT ("day", "page", "device", "metric", "bucket")
        DO UPDATE SET "count" = "WebVitalCount"."count" + 1`;
      if (Math.random() < 0.01)
        await prisma.$executeRaw`
          DELETE FROM "WebVitalCount" WHERE "day" < CURRENT_DATE - ${KEEP_DAYS}::int`;
    } catch (e) {
      pausedUntil = Date.now() + PAUSE_MS;
      logger.warn("web_vitals.not_saved", { error: String(e) });
    }
  },

  async lastWeeks(): Promise<{ rows: VitalCount[]; lastDay: string | null }> {
    const since = Prisma.sql`"day" > CURRENT_DATE - ${VITALS_DAYS}::int`;
    const rows = await prisma.$queryRaw<(VitalCount & { lastDay: string })[]>`
      SELECT "page", "device", "metric", "bucket", SUM("count")::int AS "count",
             MAX("day")::text AS "lastDay"
      FROM "WebVitalCount" WHERE ${since}
      GROUP BY "page", "device", "metric", "bucket"`;
    return {
      rows,
      lastDay:
        rows
          .map((r) => r.lastDay)
          .sort()
          .at(-1) ?? null,
    };
  },
};
