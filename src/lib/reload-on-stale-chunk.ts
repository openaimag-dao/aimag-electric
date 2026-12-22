/**
 * After a deploy, a tab opened on the previous build can request JS chunks or
 * RSC payloads that no longer exist (or a bot-protection challenge answers
 * instead). That surfaces as a scary error page although a plain reload fixes
 * it. Reload once for such errors; a guard in sessionStorage stops a loop if
 * the error survives the reload.
 */
const KEY = "aimag:stale-chunk-reload";
const WINDOW_MS = 30_000;

const PATTERNS = [
  /ChunkLoadError/i,
  /Loading (CSS )?chunk [\w-]+ failed/i,
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /Failed to fetch/i,
  /Load failed/i,
  /NetworkError when attempting to fetch/i,
  /Connection closed/i,
];

export function isStaleChunkError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  const text = `${typeof name === "string" ? name : ""} ${typeof message === "string" ? message : ""}`;
  return PATTERNS.some((re) => re.test(text));
}

/** Returns true when a reload was started. */
export function reloadOnceForStaleChunk(error: unknown): boolean {
  if (typeof window === "undefined" || !isStaleChunkError(error)) return false;
  try {
    const last = Number(window.sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < WINDOW_MS) return false;
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage blocked: without a loop guard, don't auto-reload.
    return false;
  }
  window.location.reload();
  return true;
}
