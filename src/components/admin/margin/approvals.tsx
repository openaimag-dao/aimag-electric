"use client";

import * as React from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatTiynExact } from "@/lib/money";
import { formatPercent } from "@/lib/pricing/margin";
import { decidePriceApproval } from "@/server/actions/admin";
import type { ApprovalRow } from "@/server/services/pricing-service";

const STATUS: Record<string, string> = {
  APPROVED: "Разрешено",
  REJECTED: "Отклонено",
  REPLACED: "Заменено новой ценой",
};

export function Approvals({ rows, canDecide }: { rows: ApprovalRow[]; canDecide: boolean }) {
  const [busy, setBusy] = React.useState(false);
  const pending = rows.filter((r) => r.status === "PENDING");

  async function decide(row: ApprovalRow, approve: boolean) {
    setBusy(true);
    try {
      const result = await decidePriceApproval(row.id, approve);
      if (result.ok) toast.success(approve ? "Цена разрешена и записана" : "Цена отклонена");
      else toast.error(result.error ?? "Не удалось сохранить решение");
    } catch {
      toast.error("Связь прервалась. Обновите страницу и проверьте результат.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-primary">
        Согласование цен{pending.length > 0 && ` — ждут решения: ${pending.length}`}
      </h2>
      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Товар</TableHead>
              <TableHead className="text-right">Цена</TableHead>
              <TableHead className="text-right">Маржа</TableHead>
              <TableHead>Причина</TableHead>
              <TableHead>Решение</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="font-medium text-primary">{row.label}</div>
                  <div className="text-xs text-muted-foreground">{row.target}</div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {formatTiynExact(row.amountTiyn)}
                  <div className="text-xs text-muted-foreground">
                    без согласования от {formatTiynExact(row.floorTiyn)}
                  </div>
                </TableCell>
                <TableCell
                  className={
                    row.belowCost ? "text-right text-red-600" : "text-right text-amber-700"
                  }
                >
                  {formatPercent(row.marginPercent)}
                </TableCell>
                <TableCell>
                  {row.reason}
                  <div className="text-xs text-muted-foreground" suppressHydrationWarning>
                    {row.requestedBy ?? "—"}, {new Date(row.createdAt).toLocaleString("ru-RU")}
                  </div>
                </TableCell>
                <TableCell>
                  {row.status !== "PENDING" ? (
                    <>
                      <Badge variant="muted">{STATUS[row.status] ?? row.status}</Badge>
                      <div className="text-xs text-muted-foreground">{row.decidedBy}</div>
                    </>
                  ) : canDecide ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="signal"
                        disabled={busy}
                        onClick={() => decide(row, true)}
                      >
                        Разрешить
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => decide(row, false)}
                      >
                        Отклонить
                      </Button>
                    </div>
                  ) : (
                    "Ждёт администратора"
                  )}
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  Запросов пока не было.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
