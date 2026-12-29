import Link from "next/link";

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
import type { LowPriceRow } from "@/server/services/pricing-service";

const SHOWN = 100;

/** Catalog prices that are too low at today's costs. */
export function LowPrices({
  withCost,
  total,
  low,
}: {
  withCost: number;
  total: number;
  low: LowPriceRow[];
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-display text-lg font-semibold text-primary">
          Цены каталога ниже допустимой{low.length > 0 && ` — ${low.length}`}
        </h2>
        <p className="text-sm text-muted-foreground">
          Себестоимость известна у {withCost} из {total} товаров. Остальные не проверяются.
        </p>
      </div>
      {low.length > 0 && (
        <div className="rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Товар</TableHead>
                <TableHead className="text-right">Цена сейчас</TableHead>
                <TableHead className="text-right">Не ниже</TableHead>
                <TableHead className="text-right">Маржа</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {low.slice(0, SHOWN).map((row) => (
                <TableRow key={`${row.productSku}:${row.kind}`}>
                  <TableCell>
                    <Link
                      href={`/admin/prices?q=${encodeURIComponent(row.productSku)}`}
                      className="font-medium text-primary hover:text-signal-700 hover:underline"
                    >
                      {row.productTitle}
                    </Link>
                    <div className="font-mono text-xs text-muted-foreground">{row.productSku}</div>
                  </TableCell>
                  <TableCell className="text-right">{formatTiynExact(row.amountTiyn)}</TableCell>
                  <TableCell className="text-right">{formatTiynExact(row.floorTiyn)}</TableCell>
                  <TableCell
                    className={
                      row.belowCost ? "text-right text-red-600" : "text-right text-amber-700"
                    }
                  >
                    {formatPercent(row.marginPercent)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {low.length > SHOWN && (
            <p className="border-t border-border p-3 text-sm text-muted-foreground">
              Показаны {SHOWN} с самой низкой маржой.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
