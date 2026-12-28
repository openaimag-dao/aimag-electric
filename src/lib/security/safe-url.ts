/** True for links safe to put in an href/src: http(s) or a path on this site. */
export function isSafeLink(value: string): boolean {
  if (/^\/(?![/\\])/.test(value)) return true;
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** A post-login destination, limited to this site — anything else falls back. */
export function safeCallbackPath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (/^\/(?![/\\])/.test(value) && !/[\r\n\t]/.test(value)) return value;
  // NextAuth's own redirects pass an absolute URL of this site.
  if (typeof window !== "undefined") {
    try {
      const url = new URL(value);
      if (url.origin === window.location.origin) return url.pathname + url.search + url.hash;
    } catch {
      return fallback;
    }
  }
  return fallback;
}
