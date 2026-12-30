import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import {
  CHECK_STATUS_LABELS,
  type CheckStatus,
  type QualityCheck,
} from "@/lib/admin/quality-control";
import { requireStaffPage } from "@/lib/security/rbac";
import { cn } from "@/lib/utils";
import { qualityChecks } from "@/server/services/quality-control-service";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const STATUS_STYLE: Record<CheckStatus, string> = {
  ok: "border-transparent bg-emerald-50 text-emerald-700",
  warn: "border-transparent bg-amber-100 text-amber-900",
  fail: "border-transparent bg-red-100 text-red-800",
  unknown: "border-border bg-secondary text-steel-600",
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", {
    timeZone: "Asia/Almaty",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

function CheckCard({ check }: { check: QualityCheck }) {
  return (
    <li
      aria-label={check.title}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-base font-semibold text-primary">{check.title}</h2>
        <Badge className={cn("shrink-0", STATUS_STYLE[check.status])}>
          {CHECK_STATUS_LABELS[check.status]}
        </Badge>
      </div>
      <ul className="space-y-1 text-sm text-primary">
        {check.value.map((line) => (
          <li key={line} className="break-words">
            {line}
          </li>
        ))}
      </ul>
      <dl className="mt-auto grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        <dt>Проверено</dt>
        <dd>{check.checkedAt ? formatTime(check.checkedAt) : "—"}</dd>
        <dt>Источник</dt>
        <dd>{check.source}</dd>
        <dt>Отвечает</dt>
        <dd>{check.owner}</dd>
      </dl>
      {check.links.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {check.links.map((l) =>
            l.href.startsWith("/") ? (
              <Link
                key={l.href}
                href={l.href}
                className="font-medium text-signal-700 hover:underline"
              >
                {l.label}
              </Link>
            ) : (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-signal-700 hover:underline"
              >
                {l.label}
              </a>
            )
          )}
        </div>
      )}
    </li>
  );
}

export default async function AdminQualityPage() {
  await requireStaffPage();
  const checks = await qualityChecks();
  const total = (status: CheckStatus) => checks.filter((c) => c.status === status).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="AIMAG QUALITY CONTROL"
        description="Состояние сайта по фактическим проверкам. Чего никто не измеряет, отмечено «Не проверено». Время — по Казахстану."
      />
      <div role="status" className="flex flex-wrap gap-2">
        {(["fail", "warn", "ok", "unknown"] as const).map((status) => (
          <Badge key={status} className={STATUS_STYLE[status]}>
            {CHECK_STATUS_LABELS[status]}: {total(status)}
          </Badge>
        ))}
      </div>
      <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {checks.map((c) => (
          <CheckCard key={c.id} check={c} />
        ))}
      </ul>
    </div>
  );
}
