import "server-only";

import { createHash } from "node:crypto";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { rateLimit, type RateLimitResult } from "@/lib/security/rate-limit";

/**
 * Rate limiter whose counters live in Postgres, so the limit holds across all
 * serverless instances. For actions where abuse costs something: sign-in,
 * registration, quote submission, public uploads, PDF rendering. Cheap
 * high-frequency reads (search, "load more") stay on the in-memory
 * rateLimit() — a database write per keystroke would cost more than it saves.
 *
 * Needs the RateLimitBucket table (prisma/migrations/20261228000000_*). Until
 * it is applied — or if the database hiccups — it falls back to the
 * in-memory limiter: weaker, never absent. /admin shows a warning meanwhile.
 */

const RETRY_MISSING_TABLE_MS = 5 * 60_000;
let tableMissingUntil = 0;

/** Keys contain e-mails and IPs; only a digest is stored. */
function digest(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

function isMissingTable(e: unknown): boolean {
  return /RateLimitBucket.*does not exist|42P01/s.test(String(e));
}

export async function sharedRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  // This instance alone has already seen enough: no need to ask the database.
  const local = rateLimit(`shared:${key}`, limit, windowMs);
  if (!local.ok || Date.now() < tableMissingUntil) return local;

  try {
    // One atomic statement: concurrent requests can't both read an old count.
    const [row] = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${digest(key)}, 1, now() + ${windowMs}::int * interval '1 millisecond')
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimitBucket"."resetAt" <= now()
                       THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= now()
                         THEN EXCLUDED."resetAt" ELSE "RateLimitBucket"."resetAt" END
      RETURNING "count", "resetAt"`;
    if (Math.random() < 0.01) {
      await prisma.$executeRaw`DELETE FROM "RateLimitBucket" WHERE "resetAt" < now()`;
    }
    return {
      ok: row.count <= limit,
      remaining: Math.max(0, limit - row.count),
      resetAt: row.resetAt.getTime(),
    };
  } catch (e) {
    if (isMissingTable(e)) {
      tableMissingUntil = Date.now() + RETRY_MISSING_TABLE_MS;
      logger.warn("rate_limit.table_missing", { fallback: "memory" });
    } else {
      logger.error("rate_limit.store_failed", { error: String(e), fallback: "memory" });
    }
    return local;
  }
}

/** Whether limits are really shared between instances right now (for /admin). */
export async function sharedRateLimitReady(): Promise<boolean> {
  try {
    const [row] = await prisma.$queryRaw<{ ready: boolean }[]>`
      SELECT to_regclass('"RateLimitBucket"') IS NOT NULL AS ready`;
    return row.ready;
  } catch {
    return false;
  }
}
