import { turnstileMode, type TurnstileMode } from "@/lib/security/turnstile-config";

/** Protection that is configured outside the code. Only states, never values. */
export interface SecurityHealth {
  turnstile: TurnstileMode;
  sharedRateLimit: boolean;
}

export function securityHealth(
  env: Record<string, string | undefined>,
  sharedRateLimit: boolean
): SecurityHealth {
  return { turnstile: turnstileMode(env), sharedRateLimit };
}

/** One plain sentence per problem, for the dashboard. */
export function securityWarnings(h: SecurityHealth): string[] {
  const warnings: string[] = [];
  if (h.turnstile === "off") {
    warnings.push(
      "Защита форм от ботов (Cloudflare Turnstile) не настроена — вместо неё действует строгий лимит: 5 отправок за 10 минут с одного адреса. Задайте NEXT_PUBLIC_TURNSTILE_SITE_KEY и TURNSTILE_SECRET_KEY."
    );
  }
  if (h.turnstile === "partial") {
    warnings.push(
      "Cloudflare Turnstile настроен наполовину: заданы не оба ключа, проверка не работает. Нужны и NEXT_PUBLIC_TURNSTILE_SITE_KEY, и TURNSTILE_SECRET_KEY."
    );
  }
  if (!h.sharedRateLimit) {
    warnings.push(
      "Общий счётчик попыток входа и отправок не включён: лимиты считает каждый сервер отдельно. Примените миграцию 20261228000000_rate_limit_bucket."
    );
  }
  return warnings;
}
