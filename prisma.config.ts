// prisma.config.ts opts out of Prisma's built-in .env auto-loading (see
// https://pris.ly/prisma-config) — load it ourselves so DATABASE_URL still
// resolves for CLI commands (migrate, db push, seed, studio) run outside
// Next's own env loading.
import "dotenv/config";
import { defineConfig } from "prisma/config";

import { assertDisposableDatabase, isWipingPrismaCommand } from "./prisma/seed-guard";

// `migrate reset` and `db push --force-reset` drop the whole database. The CLI
// loads this file first, so the check covers npm scripts and direct calls.
if (isWipingPrismaCommand(process.argv)) {
  assertDisposableDatabase("prisma " + process.argv.slice(2).join(" "), process.env);
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
