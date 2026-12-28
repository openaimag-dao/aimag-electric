/**
 * Copies the database to a file. Only reads the database.
 *
 *   npm run db:backup                 → backups/aimag-<time>.dump + .json
 *
 * BACKUP_DATABASE_URL (or DATABASE_URL) must be a direct or session
 * connection: Supabase port 5432, not the transaction pooler on 6543. pg_dump
 * must be at least as new as the server (production: 17).
 *
 * The file holds customers' data and password hashes: keep it private.
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

import { pgEnv, readContents, run, type Manifest } from "./pg";

async function main() {
  const url = process.env.BACKUP_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("Задайте BACKUP_DATABASE_URL");
  if (new URL(url).port === "6543") {
    throw new Error("Порт 6543 — пул транзакций, копию через него не снять. Нужен порт 5432.");
  }
  const takenAt = new Date().toISOString();
  const file = `backups/aimag-${takenAt.replace(/[:.]/g, "-")}`;
  mkdirSync("backups", { recursive: true, mode: 0o700 });
  process.umask(0o077);

  const prisma = new PrismaClient({ datasourceUrl: url });
  try {
    // pg_dump joins this transaction's snapshot, so the checksums describe
    // exactly what is in the file even while the site keeps working.
    const manifest = await prisma.$transaction(
      async (tx): Promise<Manifest> => {
        await tx.$executeRawUnsafe(`SET LOCAL TIME ZONE 'UTC'`);
        const [{ snapshot, version }] = await tx.$queryRawUnsafe<
          { snapshot: string; version: string }[]
        >(`SELECT pg_export_snapshot() AS snapshot, current_setting('server_version') AS version`);
        const [trgm] = await tx.$queryRawUnsafe<{ schema: string }[]>(
          `SELECT extnamespace::regnamespace::text AS schema FROM pg_extension WHERE extname = 'pg_trgm'`
        );
        run(
          "pg_dump",
          [
            "--format=custom",
            "--schema=public",
            "--no-owner",
            "--no-privileges",
            `--snapshot=${snapshot}`,
            `--file=${file}.dump`,
          ],
          pgEnv(url)
        );
        return {
          takenAt,
          serverVersion: version,
          trgmSchema: trgm?.schema ?? null,
          contents: await readContents(tx),
        };
      },
      { isolationLevel: "RepeatableRead", maxWait: 30_000, timeout: 30 * 60_000 }
    );
    writeFileSync(`${file}.json`, JSON.stringify(manifest, null, 2));
    const tables = Object.values(manifest.contents.tables);
    const rows = tables.reduce((n, t) => n + t.rows, 0);
    console.log(`Копия снята: ${file}.dump (таблиц: ${tables.length}, строк: ${rows})`);
    console.log("Проверьте, что она восстанавливается: npm run db:restore-check");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
