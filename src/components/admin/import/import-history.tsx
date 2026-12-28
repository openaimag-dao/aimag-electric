"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { undoImport } from "@/server/actions/admin";
import { IMPORT_KIND_LABELS, type ImportRunView } from "@/types/import";

/** An import still "running" after this long was cut off (tab closed, lost connection). */
const INTERRUPTED_AFTER_MS = 5 * 60_000;

function statusText(run: ImportRunView): string {
  if (run.status === "UNDONE") return "Отменён";
  if (run.status === "DONE") return "Завершён";
  const age = Date.now() - new Date(run.createdAt).getTime();
  return age > INTERRUPTED_AFTER_MS ? "Прерван" : "Выполняется";
}

export function ImportHistory({ runs }: { runs: ImportRunView[] }) {
  const router = useRouter();
  const [asking, setAsking] = React.useState<ImportRunView | null>(null);
  const [undoing, setUndoing] = React.useState<string | null>(null);
  const [conflicts, setConflicts] = React.useState<string[]>([]);

  async function undo(run: ImportRunView) {
    setAsking(null);
    setUndoing(run.id);
    setConflicts([]);
    let restored = 0;
    let hidden = 0;
    const kept: string[] = [];
    try {
      let cursor: string | null = null;
      do {
        const res: Awaited<ReturnType<typeof undoImport>> = await undoImport(run.id, cursor);
        if (!res.ok || !res.data) {
          toast.error(res.error ?? "Не удалось отменить импорт");
          return;
        }
        restored += res.data.restored;
        hidden += res.data.hidden;
        kept.push(...res.data.conflicts);
        cursor = res.data.nextCursor;
      } while (cursor);
      setConflicts([...new Set(kept)]);
      const hiddenText = hidden > 0 ? `, скрыто новых товаров: ${hidden}` : "";
      toast.success(`Импорт отменён. Возвращено значений: ${restored}${hiddenText}`);
    } catch {
      toast.error("Связь прервалась. Нажмите «Отменить» ещё раз — отмена продолжится.");
    } finally {
      setUndoing(null);
      router.refresh();
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-primary">Последние импорты</h2>
      {conflicts.length > 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Оставлены как есть, потому что их изменили уже после импорта: {conflicts.join(", ")}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b border-border">
              {["Когда", "Файл", "Кто", "Создано", "Обновлено", "Ошибок", "Статус", ""].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id} className="border-b border-border last:border-0">
                <td className="whitespace-nowrap px-3 py-2" suppressHydrationWarning>
                  {new Date(run.createdAt).toLocaleString("ru-RU")}
                </td>
                <td className="px-3 py-2">
                  <div className="font-medium text-primary">{run.fileName}</div>
                  <div className="text-xs text-muted-foreground">
                    {IMPORT_KIND_LABELS[run.kind]}
                  </div>
                </td>
                <td className="px-3 py-2">{run.actor ?? "—"}</td>
                <td className="px-3 py-2">{run.created}</td>
                <td className="px-3 py-2">{run.updated}</td>
                <td className="px-3 py-2">{run.failed}</td>
                <td className="px-3 py-2" suppressHydrationWarning>
                  {statusText(run)}
                </td>
                <td className="px-3 py-2 text-right">
                  {run.status !== "UNDONE" && run.created + run.updated > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={undoing !== null}
                      onClick={() => setAsking(run)}
                    >
                      {undoing === run.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Undo2 className="size-4" />
                      )}
                      Отменить
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Отменить импорт?</AlertDialogTitle>
            <AlertDialogDescription>
              Значения из файла «{asking?.fileName}» вернутся к прежним. Товары, которые создал этот
              импорт, будут скрыты с сайта, но не удалены. То, что изменили уже после импорта,
              останется как есть.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Не отменять</AlertDialogCancel>
            <AlertDialogAction onClick={() => asking && undo(asking)}>
              Отменить импорт
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
