import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

/**
 * For uptime checks: 200 when the site can read its catalog, 503 when not.
 * Public, so it says nothing about the cause — that goes to the log.
 */
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 8_000;

/**
 * After the database restarts, each pooled connection fails once before it is
 * replaced. That heals itself, so it is no reason for an alarm.
 */
async function readCatalog(attempts = 4): Promise<{ id: string } | null> {
  try {
    return await prisma.product.findFirst({ where: { published: true }, select: { id: true } });
  } catch (e) {
    if (attempts <= 1) throw e;
    await new Promise((resolve) => setTimeout(resolve, 250));
    return readCatalog(attempts - 1);
  }
}

export async function GET() {
  const startedAt = Date.now();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
  });
  let ok = false;
  try {
    ok = (await Promise.race([readCatalog(), timeout])) !== null;
    if (!ok) logger.error("health.catalog_empty");
  } catch (e) {
    logger.error("health.failed", { error: String(e), ms: Date.now() - startedAt });
  } finally {
    clearTimeout(timer);
  }
  return NextResponse.json(
    { status: ok ? "ok" : "error" },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
