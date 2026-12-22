"use client";

import * as React from "react";

import { ProductCard } from "@/components/catalog/product-card";
import { useRecentlyViewed } from "@/components/recently-viewed/recently-viewed-provider";
import { getProductsByIds } from "@/server/actions/product-lookup-actions";
import { cn } from "@/lib/utils";
import type { CatalogProduct } from "@/types/catalog";

/**
 * "Recently viewed" grid — excludes the product currently open (or the ones
 * already listed on the page, e.g. in the cart), hides itself when empty.
 */
export function RecentlyViewedSection({
  excludeProductId,
  excludeProductIds,
  className,
}: {
  excludeProductId?: string;
  excludeProductIds?: string[];
  className?: string;
}) {
  const { ids } = useRecentlyViewed();
  const [products, setProducts] = React.useState<CatalogProduct[] | null>(null);

  const excludeKey = [excludeProductId ?? "", ...(excludeProductIds ?? [])].join(",");
  const lookupIds = React.useMemo(() => {
    const skip = new Set(excludeKey.split(","));
    return ids.filter((id) => !skip.has(id)).slice(0, 8);
  }, [ids, excludeKey]);

  React.useEffect(() => {
    if (lookupIds.length === 0) {
      setProducts([]);
      return;
    }
    let cancelled = false;
    getProductsByIds(lookupIds).then((rows) => {
      if (!cancelled) setProducts(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [lookupIds]);

  if (!products || products.length === 0) return null;

  return (
    <section className={cn("border-t border-border pt-12", className)}>
      <h2 className="font-display text-2xl font-bold tracking-tight text-primary">
        Недавно просмотренные
      </h2>
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
