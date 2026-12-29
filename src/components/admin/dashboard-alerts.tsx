import Link from "next/link";
import { AlertTriangle, BellOff, ShieldAlert } from "lucide-react";

import type { NotifyHealth } from "@/lib/notify/health";
import { notifyAtRisk } from "@/lib/notify/health";

/** "1 заявка", "3 заявки", "8 заявок". */
function quotesWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "заявка";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "заявки";
  return "заявок";
}

/**
 * The first thing staff see after signing in when a customer is left
 * waiting: new quotes nobody answered in time, and notification
 * channels that may never reach anyone.
 */
export function DashboardAlerts({
  quotesWaiting,
  notify,
  security,
  approvalsPending,
  overdueTasks,
}: {
  quotesWaiting: number;
  notify: NotifyHealth;
  /** Ready-made sentences from lib/security/config-health.ts. */
  security: string[];
  /** Prices below cost or the lowest margin, waiting for an administrator. */
  approvalsPending: number;
  /** Open CRM tasks past their time. */
  overdueTasks: number;
}) {
  const risk = notifyAtRisk(notify);
  if (
    quotesWaiting === 0 &&
    !risk &&
    security.length === 0 &&
    approvalsPending === 0 &&
    overdueTasks === 0
  )
    return null;

  return (
    <div className="grid gap-3" role="region" aria-label="Требует внимания">
      {quotesWaiting > 0 && (
        <Link
          href="/admin/quotes?waiting=1"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 transition-colors hover:bg-amber-100"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            <span className="font-semibold">
              {quotesWaiting} {quotesWord(quotesWaiting)} ждут ответа дольше срока
            </span>
            <span className="block text-sm">
              Клиенты не получили КП. Открыть заявки и сменить статус →
            </span>
          </span>
        </Link>
      )}
      {overdueTasks > 0 && (
        <Link
          href="/admin/crm/tasks"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 transition-colors hover:bg-amber-100"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span className="font-semibold">Просроченные задачи в CRM: {overdueTasks} →</span>
        </Link>
      )}
      {approvalsPending > 0 && (
        <Link
          href="/admin/margin"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 transition-colors hover:bg-amber-100"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span className="font-semibold">
            Низкие цены ждут решения администратора: {approvalsPending} →
          </span>
        </Link>
      )}
      {risk && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
          <BellOff className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold">Уведомления о новых заявках могут не доходить</p>
            <p className="mt-1">
              {notify.email && notify.emailSandboxSender
                ? "Письма уходят с тестового отправителя Resend (onboarding@resend.dev) — он доставляет только на почту владельца аккаунта Resend. Подтвердите домен в Resend и задайте NOTIFY_EMAIL_FROM в Vercel."
                : "Почта (RESEND_API_KEY, NOTIFY_EMAIL_TO) не настроена."}{" "}
              {!notify.telegram &&
                "Telegram не подключён: задайте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID."}
            </p>
          </div>
        </div>
      )}
      {security.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="text-sm">
            <p className="font-semibold">Защита сайта настроена не полностью</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {security.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
