import { CrmSettings } from "@/components/admin/crm/tasks/crm-settings";
import { WorkListTable } from "@/components/admin/crm/tasks/work-list";
import { AdminPageHeader } from "@/components/admin/page-header";
import { DEFAULT_REPLY_HOURS } from "@/lib/crm/deadlines";
import { requireStaffPage } from "@/lib/security/rbac";
import {
  crmTablesReady,
  dealStages,
  replyHours,
  replyStats,
  workList,
} from "@/server/services/crm-deadline-service";

export const dynamic = "force-dynamic";

export default async function AdminTasksPage() {
  const actor = await requireStaffPage();
  const [items, stages, hours, stats, ready] = await Promise.all([
    workList(actor.id),
    dealStages(),
    replyHours(),
    replyStats(),
    crmTablesReady(),
  ]);
  const norm = hours
    ? `${hours} раб. ч (Пн–Пт, 09:00–18:00, без учёта праздников)`
    : `${DEFAULT_REPLY_HOURS} ч с момента заявки`;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Задачи и сроки"
        description="Заявки без ответа, задачи и сделки, которым нужно внимание. Просроченные — первыми."
      />
      <p className="rounded-xl border border-border bg-card p-4 text-sm text-primary">
        Срок ответа на заявку: {norm}. За 30 дней ответили в срок:{" "}
        <span className="font-medium">
          {stats && stats.replied > 0 ? `${stats.inTime} из ${stats.replied}` : "нет данных"}
        </span>
      </p>
      <WorkListTable items={items} />
      {actor.role === "ADMIN" &&
        (ready ? (
          <CrmSettings stages={stages} replyHours={hours} />
        ) : (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            Настройка стадий и сроков ещё не включена: примените миграцию
            20261230000000_crm_deadlines. До этого действуют прежние стадии и срок ответа — сутки.
          </p>
        ))}
    </div>
  );
}
