/** Anything with a header getter: Next's headers(), a Request's Headers. */
interface HeaderSource {
  get(name: string): string | null;
}

/**
 * Caller's IP for rate limiting and the audit trail. On Vercel the platform
 * overwrites x-forwarded-for, so a client can't forge it. When self-hosting,
 * put a proxy that does the same in front of the app.
 */
export function clientIp(headers: HeaderSource): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown"
  );
}
