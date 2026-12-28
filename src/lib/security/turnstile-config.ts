/**
 * Is the Cloudflare Turnstile check really on? Both halves are needed: the
 * site key draws the widget in the browser, the secret verifies its answer.
 * Only one of them is a broken setup, not a working one.
 */
export type TurnstileMode = "on" | "off" | "partial";

export function turnstileMode(env: Record<string, string | undefined>): TurnstileMode {
  const site = Boolean(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const secret = Boolean(env.TURNSTILE_SECRET_KEY);
  if (site && secret) return "on";
  return site || secret ? "partial" : "off";
}
