import Link from "next/link";

import { availabilityLabels } from "@/config/catalog-sort";
import { catalogPrice } from "@/lib/starting-price";
import type { CatalogProductDTO } from "@/server/dto";

/** Every item of a product family with its availability and price, one row each. */
export function ProductPriceTable({
  heading,
  products,
}: {
  heading: string;
  products: CatalogProductDTO[];
}) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-semibold text-primary">{heading}</h2>
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium sm:px-4">Наименование</th>
              <th className="hidden px-4 py-2 font-medium sm:table-cell">Наличие</th>
              <th className="px-3 py-2 text-right font-medium sm:px-4">Цена с НДС</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-t border-border">
                <td className="px-3 py-2.5 sm:px-4">
                  <Link
                    href={`/catalog/${product.slug}`}
                    prefetch={false}
                    className="text-primary underline-offset-2 [overflow-wrap:anywhere] hover:text-signal-700 hover:underline"
                  >
                    {product.title}
                  </Link>
                </td>
                <td className="hidden whitespace-nowrap px-4 py-2.5 text-muted-foreground sm:table-cell">
                  {availabilityLabels[product.availability]}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums sm:px-4">
                  {product.price === null
                    ? "по запросу"
                    : `${catalogPrice(product.title, product.price)}/${product.unit}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
