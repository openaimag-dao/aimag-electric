import { turnstileMode, type TurnstileMode } from "@/lib/security/turnstile-config";

/** Protection that is configured outside the code. Only states, never values. */
export interface SecurityHealth {
  turnstile: TurnstileMode;
  sharedRateLimit: boolean;
  /** Tables behind "undo import" and duplicate-request protection. */
  journalTables: boolean;
  /** Tables of price history, costs and approvals. */
  pricingTables: boolean;
}

export function securityHealth(
  env: Record<string, string | undefined>,
  sharedRateLimit: boolean,
  journalTables: boolean,
  pricingTables: boolean
): SecurityHealth {
  return { turnstile: turnstileMode(env), sharedRateLimit, journalTables, pricingTables };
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
  if (!h.journalTables) {
    warnings.push(
      "Импорт нельзя отменить, а повторно отправленная заявка создаст дубль: в базе нет нужных таблиц. Примените миграцию 20261228100000_import_journal_and_form_submission."
    );
  }
  if (!h.pricingTables) {
    warnings.push(
      "История цен не ведётся, а цена ниже себестоимости не блокируется: в базе нет нужных таблиц. Примените миграцию 20261229000000_price_history_and_costs."
    );
  }
  return warnings;
}
