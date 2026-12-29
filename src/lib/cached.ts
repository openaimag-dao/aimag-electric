import "server-only";

import { unstable_cache } from "next/cache";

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

/**
 * unstable_cache whose background refresh finishes. A stale value is returned
 * at once and refreshed after the response, but Vercel freezes the server then
 * unless told to wait. The frozen refresh woke up with the next request, found
 * its 30 seconds for a database connection over and failed (P2024).
 */
export function cached<Args extends unknown[], T>(
  load: (...args: Args) => Promise<T>,
  keyParts: string[],
  options: { tags?: string[]; revalidate?: number | false }
): (...args: Args) => Promise<T> {
  return unstable_cache(
    (...args: Args) => {
      const loading = load(...args);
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
