"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toggleActivityDone } from "@/server/actions/admin";
import type { WorkItem } from "@/server/services/crm-deadline-service";

const KIND = { quote: "Заявка", task: "Задача", deal: "Сделка" } as const;

// A fixed zone: the server and the browser must print the same text.
const time = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Almaty",
});

export function WorkListTable({ items }: { items: WorkItem[] }) {
  const router = useRouter();
  const [mine, setMine] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  const shown = mine ? items.filter((i) => i.mine) : items;

  async function finish(id: string) {
    setBusy(id);
    try {
      const result = await toggleActivityDone(id, true);
      if (result.ok) {
        toast.success("Задача выполнена");
        router.refresh();
      } else toast.error(result.error ?? "Ошибка");
    } catch {
      toast.error("Связь прервалась. Обновите страницу.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-3" aria-label="Список дел">
      <div className="flex gap-2">
        <Button variant={mine ? "outline" : "signal"} size="sm" onClick={() => setMine(false)}>
          Все ({items.length})
        </Button>
        <Button variant={mine ? "signal" : "outline"} size="sm" onClick={() => setMine(true)}>
          Мои ({items.filter((i) => i.mine).length})
        </Button>
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {shown.map((i) => (
          <li key={i.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <div className="min-w-0 flex-1 basis-60">
              <Link href={i.href} className="text-sm font-medium text-primary hover:underline">
                {i.title}
              </Link>
              <p className="text-xs text-muted-foreground">
                {[KIND[i.kind], i.detail, i.responsible ?? "ответственный не назначен"]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <span
              className={cn(
                "text-xs",
                i.overdue ? "font-medium text-red-600" : "text-muted-foreground"
              )}
            >
              {i.dueAt
                ? `${i.overdue ? "просрочено" : "до"} ${time.format(new Date(i.dueAt))}`
                : i.overdue
                  ? "требует внимания"
                  : "без срока"}
            </span>
            {i.taskId && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy === i.taskId}
                onClick={() => finish(i.taskId!)}
              >
                Выполнено
              </Button>
            )}
          </li>
        ))}
        {shown.length === 0 && (
          <li className="p-6 text-center text-sm text-muted-foreground">Срочных дел нет.</li>
        )}
      </ul>
    </section>
  );
}
