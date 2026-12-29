"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { TablePager } from "@/components/admin/table-pager";
import { TableToolbar } from "@/components/admin/table-toolbar";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminTableUrl } from "@/hooks/use-admin-table-url";
import { formatTiynExact } from "@/lib/money";
import { undoBulkPriceChange } from "@/server/actions/admin";
import type { BulkRun, HistoryRow } from "@/server/services/price-history";

const KINDS: Record<string, string> = { BASE: "Базовая", WHOLESALE: "Оптовая", PROMO: "Акция" };
const SOURCES: Record<string, string> = {
  MANUAL: "Вручную",
  BULK: "Массово",
  IMPORT: "Импорт",
  APPROVAL: "Согласование",
  UNDO: "Отмена",
};

const formatWhen = (iso: string) => new Date(iso).toLocaleString("ru-RU");

export function HistoryManager({
  view,
  rows,
  total,
  page,
  pageCount,
  bulkRuns,
}: {
  view: "prices" | "stock";
  rows: HistoryRow[];
  total: number;
  page: number;
  pageCount: number;
  bulkRuns: BulkRun[];
}) {
  const table = useAdminTableUrl();
  const show = (value: number | null) =>
    value === null ? "—" : view === "prices" ? formatTiynExact(value) : String(value);
  const change = (row: HistoryRow) =>
    row.before && row.after !== null
      ? `${row.after >= row.before ? "+" : "−"}${Math.abs((row.after / row.before - 1) * 100).toFixed(1)}%`
      : "";

  return (
    <div className="space-y-6">
      {bulkRuns.length > 0 && <BulkRuns runs={bulkRuns} />}
      <div className="space-y-4">
        <TableToolbar
          query={table.searchInput}
          onQueryChange={table.setSearchInput}
          placeholder="Поиск по товару или SKU…"
          count={total}
        />
        <div className="rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Когда</TableHead>
                <TableHead>Товар</TableHead>
                <TableHead>{view === "prices" ? "Тип цены" : "Склад"}</TableHead>
                <TableHead className="text-right">Было</TableHead>
                <TableHead className="text-right">Стало</TableHead>
                <TableHead>Как</TableHead>
                <TableHead>Кто</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap" suppressHydrationWarning>
                    {formatWhen(row.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-primary">{row.productTitle}</div>
                    <div className="font-mono text-xs text-muted-foreground">{row.productSku}</div>
                  </TableCell>
                  <TableCell>{KINDS[row.what] ?? row.what}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">{show(row.before)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right font-medium text-primary">
                    {show(row.after)}
                    <div className="text-xs font-normal text-muted-foreground">{change(row)}</div>
                  </TableCell>
                  <TableCell>{SOURCES[row.source] ?? row.source}</TableCell>
                  <TableCell className="text-muted-foreground">{row.actor ?? "—"}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    {table.query.q ? "Ничего не найдено." : "Изменений пока нет."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <TablePager page={page} pageCount={pageCount} setPage={table.setPage} />
      </div>
    </div>
  );
}

function BulkRuns({ runs }: { runs: BulkRun[] }) {
  const router = useRouter();
  const [asking, setAsking] = React.useState<BulkRun | null>(null);
  const [undoing, setUndoing] = React.useState<string | null>(null);

  async function undo(run: BulkRun) {
    setAsking(null);
    setUndoing(run.batchId);
    try {
      const result = await undoBulkPriceChange(run.batchId);
      if (!result.ok || !result.data) {
        toast.error(result.error ?? "Не удалось отменить");
        return;
      }
      const { restored, kept } = result.data;
      toast.success(
        `Возвращено цен: ${restored}${kept > 0 ? `, оставлено изменённых позже: ${kept}` : ""}`
      );
      router.refresh();
    } catch {
      toast.error("Связь прервалась. Обновите страницу и проверьте результат.");
    } finally {
      setUndoing(null);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-primary">Массовые изменения цен</h2>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {runs.map((run) => (
          <li
            key={run.batchId}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <span>
              <span className="font-medium text-primary" suppressHydrationWarning>
                {formatWhen(run.createdAt)}
              </span>{" "}
              <span className="text-muted-foreground">
                · товаров: {run.count} · {run.actor ?? "—"}
              </span>
            </span>
            {run.undone ? (
              <span className="text-muted-foreground">Отменено</span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={undoing !== null}
                onClick={() => setAsking(run)}
              >
                {undoing === run.batchId ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Undo2 className="size-4" />
                )}
                Отменить
              </Button>
            )}
          </li>
        ))}
      </ul>
      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Вернуть прежние цены?</AlertDialogTitle>
            <AlertDialogDescription>
              Товаров: {asking?.count}. Цены, которые изменили уже после этого, останутся как есть.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Не возвращать</AlertDialogCancel>
            <AlertDialogAction onClick={() => asking && undo(asking)}>
              Вернуть цены
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
