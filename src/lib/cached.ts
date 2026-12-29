import "server-only";

import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/prisma";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { logger } from "@/lib/logger";

/**
 * Keeps the server running until the promise settles. The same as waitUntil of
 * @vercel/functions, which brings 14 more packages. Outside Vercel: nothing.
 */
function waitUntil(promise: Promise<unknown>): void {
  type Holder = { get?: () => { waitUntil?: (p: Promise<unknown>) => void } | undefined };
  const holder = (globalThis as unknown as Record<symbol, Holder | undefined>)[
    Symbol.for("@vercel/request-context")
  ];
  holder?.get?.()?.waitUntil?.(promise);
}

/** Time to store the fresh value after it is loaded. */
const STORE_MS = 500;

/** How soon a change made directly in the database shows up on the site. */
const VERSION_SECONDS = 600;

/** Catalog data is loaded again after a change; this is only the upper limit. */
const DATA_SECONDS = 6 * 3600;

/** One page reads several caches — ask the shared cache for the version once. */
const VERSION_MEMO_MS = 5_000;

/**
 * unstable_cache whose background refresh finishes. A stale value is returned
 * at once and refreshed after the response, but Vercel freezes the server then
 * unless told to wait. The frozen refresh woke up with the next request, found
 * its 30 seconds for a database connection over and failed (P2024).
 */
function store<Args extends unknown[], T>(
  load: (...args: Args) => Promise<T>,
  keyParts: string[],
  options: { tags?: string[]; revalidate: number }
): (...args: Args) => Promise<T> {
  const running = new Map<string, Promise<T>>();
  return unstable_cache(
    (...args: Args) => {
      // Pages asking at the same moment share one load. Without it every page
      // of a build read the same list from the database on its own.
      const key = JSON.stringify(args);
      const shared = running.get(key);
      if (shared) return shared;
      const loading = load(...args).finally(() => running.delete(key));
      running.set(key, loading);
      waitUntil(
        loading.then(
          () => new Promise<void>((resolve) => setTimeout(resolve, STORE_MS)),
          () => undefined // the caller handles the error
        )
      );
      return loading;
    },
    keyParts,
    options
  );
}

/**
 * A short text that changes with any write to the catalog tables, whoever made
 * it: the admin, an import or SQL run directly in the database. PostgreSQL
 * counts the written rows itself. The price counts change when a price starts
 * or ends by date, without a write.
 */
const loadVersion = store(
  async (): Promise<string> => {
    const [row] = await prisma.$queryRaw<{ version: string }[]>`
      SELECT CONCAT_WS('-',
        (SELECT SUM(n_tup_ins + n_tup_upd + n_tup_del) FROM pg_stat_user_tables
          WHERE schemaname = current_schema() AND relname IN (
            'Product', 'ProductImage', 'ProductDocument', 'ProductReviewFlag', 'Category', 'Brand',
            'Attribute', 'AttributeValue', 'Price', 'Stock', 'Warehouse', 'Review')),
        (SELECT COUNT(*) FROM "Price" WHERE "validFrom" <= now() AT TIME ZONE 'utc'),
        (SELECT COUNT(*) FROM "Price" WHERE "validTo" <= now() AT TIME ZONE 'utc')
      ) AS version`;
    return row.version;
  },
  ["catalog-version-v1"],
  { tags: Object.values(CACHE_TAGS), revalidate: VERSION_SECONDS }
);

let memo: { version: string; until: number } | null = null;

async function catalogVersion(): Promise<string> {
  if (memo && memo.until > Date.now()) return memo.version;
  let version: string;
  try {
    version = await loadVersion();
  } catch (e) {
    // Without a version the data is simply loaded every 10 minutes.
    logger.error("catalog.version_failed", { error: String(e) });
    version = `t${Math.floor(Date.now() / 1000 / VERSION_SECONDS)}`;
  }
  memo = { version, until: Date.now() + VERSION_MEMO_MS };
  return version;
}

/**
 * Cache for catalog data. It is read from the database again only after the
 * catalog has changed (see loadVersion) or an admin write cleared its tags:
 * reloading it on a timer used up the database traffic allowance.
 *
 * Never call one cached() function inside another: Next.js skips the inner
 * cache there and goes to the database.
 *
 * Entries outlive a deployment. Bump the key when the shape or meaning of the
 * data changes.
 */
export function cached<Args extends unknown[], T>(
  load: (...args: Args) => Promise<T>,
  keyParts: string[],
  options: { tags?: string[] }
): (...args: Args) => Promise<T> {
  const read = store((_version: string, ...args: Args) => load(...args), keyParts, {
    ...options,
    revalidate: DATA_SECONDS,
  });
  return async (...args: Args) => read(await catalogVersion(), ...args);
}
