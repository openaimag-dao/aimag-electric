import { spawnSync } from "node:child_process";
import type { PrismaClient } from "@prisma/client";

/** What the database holds, for comparing a copy with its original. */
export interface Contents {
  tables: Record<string, { rows: number; checksum: string }>;
  indexes: number;
  constraints: number;
}

export interface Manifest {
  takenAt: string;
  serverVersion: string;
  /** Schema of the pg_trgm extension: search indexes refer to it. */
  trgmSchema: string | null;
  contents: Contents;
}

type Queryable = Pick<PrismaClient, "$queryRawUnsafe">;

/** Connection settings for pg_dump/pg_restore, as variables: a password in the arguments is visible to other processes. */
export function pgEnv(url: string, database?: string): NodeJS.ProcessEnv {
  const u = new URL(url);
  return {
    ...process.env,
    PGHOST: u.hostname,
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: database ?? u.pathname.slice(1),
  };
}

export function run(command: string, args: string[], env: NodeJS.ProcessEnv): void {
  const { status, error } = spawnSync(command, args, { env, stdio: "inherit" });
  if (error) throw new Error(`${command} не запустилась: ${error.message}`);
  if (status !== 0) throw new Error(`${command} завершилась с ошибкой (код ${status})`);
}

export async function readContents(db: Queryable): Promise<Contents> {
  const names = await db.$queryRawUnsafe<{ name: string }[]>(
    `SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY 1`
  );
  const tables: Contents["tables"] = {};
  for (const { name } of names) {
    const table = `public."${name.replaceAll('"', '""')}"`;
    const [row] = await db.$queryRawUnsafe<{ rows: number; checksum: string }[]>(
      `SELECT count(*)::int AS rows,
              coalesce(md5(string_agg(md5(t::text), '' ORDER BY md5(t::text))), '') AS checksum
       FROM ${table} t`
    );
    tables[name] = row;
  }
  const [counts] = await db.$queryRawUnsafe<{ indexes: number; constraints: number }[]>(
    `SELECT (SELECT count(*)::int FROM pg_indexes WHERE schemaname = 'public') AS indexes,
            (SELECT count(*)::int FROM pg_constraint
              WHERE connamespace = 'public'::regnamespace AND contype <> 'n') AS constraints`
  );
  return { tables, ...counts };
}
