/**
 * Stops commands that wipe data from running against anything but a database
 * on this machine. An allowlist, not a list of known providers: an unknown
 * host is refused.
 */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1", "db", "postgres"]);

type Env = Record<string, string | undefined>;

/** Returns why the database must not be wiped, or null when it is disposable. */
export function wipeProblem(env: Env): string | null {
  if (!env.DATABASE_URL) return "DATABASE_URL is not set";
  let host: string;
  try {
    host = new URL(env.DATABASE_URL).hostname;
  } catch {
    return "DATABASE_URL is not a valid connection string";
  }
  if (env.VERCEL || env.VERCEL_ENV) return "this is a Vercel environment";
  if (LOCAL_HOSTS.has(host)) return null;
  // Deliberate, typed-out exception for a remote TEST database. It has to
  // name the exact host, so a leftover value can't cover another database.
  if (env.ALLOW_WIPE_DATABASE_HOST === host) return null;
  return `the database host "${host}" is not on this machine`;
}

export function assertDisposableDatabase(command: string, env: Env): void {
  const problem = wipeProblem(env);
  if (!problem) return;
  throw new Error(
    `${command} refused: ${problem}. It deletes existing data. ` +
      "Only for a remote TEST database you are ready to lose: set " +
      "ALLOW_WIPE_DATABASE_HOST to its exact host name."
  );
}

/** Prisma CLI commands that drop data. */
export function isWipingPrismaCommand(argv: string[]): boolean {
  const args = argv.slice(2);
  return (
    (args.includes("migrate") && args.includes("reset")) ||
    args.includes("--force-reset") ||
    args.includes("--accept-data-loss")
  );
}
