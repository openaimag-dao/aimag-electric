import Link from "next/link";

import { formatTenge } from "@/lib/money";
import { pricesByPower, type PowerPrice } from "@/lib/power-prices";

export interface PowerPriceLabels {
  heading: string;
  power: string;
  oil: string;
  dry: string;
  onRequest: string;
  note: string;
}

function Cell({ item, labels }: { item: PowerPrice["tmg"]; labels: PowerPriceLabels }) {
  if (!item) return <span className="text-muted-foreground">—</span>;
  return (
    <Link
      href={`/catalog/${item.slug}`}
      prefetch={false}
      className="text-primary underline-offset-2 hover:text-signal-700 hover:underline"
    >
      {item.price === null ? labels.onRequest : formatTenge(item.price)}
    </Link>
  );
}

/** Oil and dry power transformers side by side: one row per rated power. */
export function PowerPriceTable({
  products,
  labels,
}: {
  products: Parameters<typeof pricesByPower>[0];
  labels: PowerPriceLabels;
}) {
  const rows = pricesByPower(products);
  if (rows.length === 0) return null;
  return (
    <section className="mb-10 max-w-3xl">
      <h2 className="font-display text-xl font-semibold text-primary">{labels.heading}</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-2 py-2 font-medium sm:px-4">{labels.power}</th>
              <th className="px-2 py-2 text-right font-medium sm:px-4">{labels.oil}</th>
              <th className="px-2 py-2 text-right font-medium sm:px-4">{labels.dry}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.power} className="border-t border-border tabular-nums">
                <td className="px-2 py-2.5 font-medium text-primary sm:px-4">{row.power}</td>
                <td className="whitespace-nowrap px-2 py-2.5 text-right sm:px-4">
                  <Cell item={row.tmg} labels={labels} />
                </td>
                <td className="whitespace-nowrap px-2 py-2.5 text-right sm:px-4">
                  <Cell item={row.tsl} labels={labels} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{labels.note}</p>
    </section>
  );
}
