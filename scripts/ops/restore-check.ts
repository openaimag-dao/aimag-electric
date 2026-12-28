/**
 * Proves that a copy made by `npm run db:backup` can be restored: restores it
 * into a new temporary database on a local server and compares every table,
 * row by row (checksums), plus indexes and constraints.
 *
 *   npm run db:restore-check [backups/….dump]      default: the newest copy
 *
 * RESTORE_CHECK_SERVER_URL (or DATABASE_URL) points at the local server, which
 * must be at least as new as the original and as the pg_restore in use (a newer
 * pg_restore sends settings an older server rejects). Nothing on it is changed: the
 * temporary database is created for the check and dropped afterwards.
 */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

import { wipeProblem } from "../../prisma/seed-guard";
import { pgEnv, readContents, run, type Manifest } from "./pg";

function newestCopy(): string {
  const [name] = readdirSync("backups")
    .filter((f) => f.endsWith(".dump"))
    .sort()
    .reverse();
  if (!name) throw new Error("В папке backups нет копий");
  return `backups/${name}`;
}

async function main() {
  const file = process.argv[2] ?? newestCopy();
  const manifest: Manifest = JSON.parse(readFileSync(file.replace(/\.dump$/, ".json"), "utf8"));
  const serverUrl = process.env.RESTORE_CHECK_SERVER_URL || process.env.DATABASE_URL;
  const problem = wipeProblem({ ...process.env, DATABASE_URL: serverUrl });
  if (problem) throw new Error(`Проверка идёт только на локальном сервере: ${problem}`);

  const database = `restore_check_${Date.now()}`;
  const url = new URL(serverUrl!);
  url.pathname = `/${database}`;
  const server = new PrismaClient({ datasourceUrl: serverUrl });
  let created = false;
  try {
    await server.$executeRawUnsafe(`CREATE DATABASE "${database}"`);
    created = true;
    const copy = new PrismaClient({ datasourceUrl: url.toString() });
    try {
      if (manifest.trgmSchema) {
        const schema = `"${manifest.trgmSchema.replace(/"/g, "")}"`;
        await copy.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
        await copy.$executeRawUnsafe(`CREATE EXTENSION pg_trgm SCHEMA ${schema}`);
      }
      const args = ["--schema=public", "--no-owner", "--no-privileges", "--exit-on-error"];
      run("pg_restore", [...args, `--dbname=${database}`, file], pgEnv(url.toString()));
      const actual = await copy.$transaction(
        async (tx) => {
          await tx.$executeRawUnsafe(`SET LOCAL TIME ZONE 'UTC'`);
          return readContents(tx);
        },
        { maxWait: 30_000, timeout: 30 * 60_000 }
      );
      report(manifest, actual);
    } finally {
      await copy.$disconnect();
    }
  } finally {
    if (created) await server.$executeRawUnsafe(`DROP DATABASE "${database}"`);
    await server.$disconnect();
  }
}

function report({ contents, takenAt }: Manifest, actual: Manifest["contents"]) {
  const problems: string[] = [];
  const names = new Set([...Object.keys(contents.tables), ...Object.keys(actual.tables)]);
  for (const name of names) {
    const [was, is] = [contents.tables[name], actual.tables[name]];
    if (!was || !is) problems.push(`${name}: таблицы нет ${is ? "в описании" : "в копии"}`);
    else if (was.rows !== is.rows)
      problems.push(`${name}: строк было ${was.rows}, стало ${is.rows}`);
    else if (was.checksum !== is.checksum) problems.push(`${name}: содержимое отличается`);
  }
  for (const key of ["indexes", "constraints"] as const) {
    if (contents[key] !== actual[key])
      problems.push(`${key}: было ${contents[key]}, стало ${actual[key]}`);
  }
  if (problems.length > 0) throw new Error(`Копия НЕ совпала:\n${problems.join("\n")}`);
  const rows = Object.values(actual.tables).reduce((n, t) => n + t.rows, 0);
  console.log(
    `Копия от ${takenAt} восстановлена и совпала: таблиц ${names.size}, строк ${rows}, ` +
      `индексов ${actual.indexes}, ограничений ${actual.constraints}`
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
