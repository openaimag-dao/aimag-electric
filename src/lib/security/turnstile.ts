import "server-only";

import { logger } from "@/lib/logger";
import { sharedRateLimit } from "@/lib/security/shared-rate-limit";
import { turnstileMode } from "@/lib/security/turnstile-config";

const FALLBACK_WINDOW_MS = 10 * 60_000;
const FALLBACK_LIMIT = 5;

const NOT_HUMAN = "Не удалось подтвердить, что вы не робот. Обновите страницу и попробуйте снова.";
const TOO_MANY = "Слишком много отправок подряд. Подождите 10 минут или позвоните нам.";

/**
 * Without a working bot check a form must not simply be open: a much
 * stricter limit applies instead. Real customers still get through — losing
 * a quote is worse than a slow spammer — but a script no longer does.
 */
async function strictLimit(form: string, ip: string, reason: string): Promise<string | null> {
  logger[process.env.NODE_ENV === "production" ? "error" : "warn"]("turnstile.degraded", {
    form,
    reason,
  });
  const limit = await sharedRateLimit(
    `no-turnstile:${form}:${ip}`,
    FALLBACK_LIMIT,
    FALLBACK_WINDOW_MS
  );
  return limit.ok ? null : TOO_MANY;
}

/**
 * Bot check for a public form. Returns null when the submission may proceed,
 * otherwise the message to show.
 *
 * Verifies the Cloudflare Turnstile token when both keys are set. When they
 * aren't, or Cloudflare can't be reached, strictLimit() takes over; staff
 * see the misconfiguration on /admin.
 */
export async function botCheckProblem(
  form: string,
  token: string | undefined,
  ip: string
): Promise<string | null> {
  const mode = turnstileMode(process.env);
  if (mode !== "on") return strictLimit(form, ip, `config_${mode}`);
  if (!token) return NOT_HUMAN;

  try {
    const body = new URLSearchParams({
      secret: process.env.TURNSTILE_SECRET_KEY!,
      response: token,
      remoteip: ip,
    });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return strictLimit(form, ip, `cloudflare_${res.status}`);
    const result: { success?: boolean } = await res.json();
    return result.success === true ? null : NOT_HUMAN;
  } catch {
    return strictLimit(form, ip, "cloudflare_unreachable");
  }
}
