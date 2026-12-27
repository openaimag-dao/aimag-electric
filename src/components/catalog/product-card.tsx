import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AddToCartWithQty } from "@/components/cart/add-to-cart-with-qty";
import { ProductThumbnail } from "@/components/catalog/product-thumbnail";
import { cardSpecs } from "@/lib/card-specs";
import { InCartNote } from "@/components/cart/in-cart-note";
import { ProductPrice } from "@/components/catalog/product-price";
import { AvailabilityBadge } from "@/components/catalog/availability-badge";
import { FavoriteButton } from "@/components/catalog/favorite-button";
import { CompareToggleButton } from "@/components/catalog/compare-toggle-button";
import { QuickViewDialog } from "@/components/catalog/quick-view-dialog";
import { brandLabel } from "@/lib/brand-label";
import { formatTenge } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CatalogProduct } from "@/types/catalog";

/**
 * Catalog product card: visual, title, manufacturer, SKU, price, availability
 * and CTAs. On phones it is always a compact row (photo left, two to three
 * products per screen); from `sm` up it is a tile, or a row with `layout="list"`.
 */
export function ProductCard({
  product,
  priority = false,
  layout = "grid",
}: {
  product: CatalogProduct;
  /** Mark true only for the first card above the fold (LCP). */
  priority?: boolean;
  /** Tablet/desktop arrangement; phones ignore it. */
  layout?: "grid" | "list";
}) {
  const href = `/catalog/${product.slug}`;
  const grid = layout === "grid";
  const brand = brandLabel(product.manufacturer);

  const specs = cardSpecs(product);

  return (
    <article
      className={cn(
        "group grid grid-cols-[96px_minmax(0,1fr)] gap-3 overflow-hidden rounded-xl border border-border bg-card p-3 transition-all hover:border-signal/60",
        grid
          ? "sm:flex sm:flex-col sm:gap-0 sm:p-0 sm:hover:-translate-y-0.5 sm:hover:shadow-lg"
          : "sm:grid-cols-[96px_minmax(0,1fr)_250px] sm:items-center sm:gap-4"
      )}
    >
      <div className="relative">
        <Link href={href} aria-label={product.title}>
          <ProductThumbnail
            categorySlug={product.categorySlug}
            imageUrl={product.image}
            isExample={product.imageIsExample}
            alt={product.title}
            className={cn("h-24 w-full rounded-lg", grid && "sm:h-40 sm:rounded-none")}
            priority={priority}
          />
        </Link>
        {product.badge && (
          <Badge
            variant="signal"
            className={cn(
              "absolute left-0 top-0 shadow-sm",
              grid ? "sm:left-3 sm:top-3" : "sm:hidden"
            )}
          >
            {product.badge}
          </Badge>
        )}
        {grid && (
          <AvailabilityBadge
            status={product.availability}
            lowStock={product.lowStock}
            className="absolute right-3 top-3 hidden shadow-sm sm:inline-flex"
          />
        )}
        <div
          className={cn(
            "flex justify-between",
            grid && "sm:pointer-events-none sm:absolute sm:inset-x-3 sm:bottom-3"
          )}
        >
          <CompareToggleButton
            productId={product.id}
            className={cn("shadow-none", grid && "sm:pointer-events-auto sm:shadow-sm")}
          />
          <FavoriteButton
            productId={product.id}
            className={cn("shadow-none", grid && "sm:pointer-events-auto sm:shadow-sm")}
          />
        </div>
      </div>

      <div className={cn("flex min-w-0 flex-col", grid && "sm:flex-1 sm:p-4 sm:pb-0")}>
        {/* Manufacturer + SKU */}
        <div
          className={cn(
            "order-2 mt-1 flex items-center gap-2 text-xs",
            grid && "sm:order-none sm:mt-0 sm:justify-between"
          )}
        >
          {brand && <span className="truncate font-medium text-signal-700">{brand}</span>}
          <span className="shrink-0 font-mono text-muted-foreground">Арт. {product.sku}</span>
        </div>

        <h3
          className={cn(
            "order-1 font-display text-sm font-semibold leading-snug text-primary",
            grid && "sm:order-none sm:mt-1.5"
          )}
        >
          <Link
            href={href}
            title={product.title}
            className="line-clamp-3 transition-colors hover:text-signal-700"
          >
            {product.title}
          </Link>
        </h3>

        {specs.length > 0 && (
          <div className={cn("order-3 mt-1.5 flex flex-wrap gap-1", grid && "sm:mt-2.5")}>
            {specs.map((spec) => (
              <span
                key={spec}
                className="rounded border border-border bg-secondary/60 px-1.5 py-0.5 font-mono text-[10px] text-steel-600"
              >
                {spec}
              </span>
            ))}
          </div>
        )}

        <div className={cn("order-4 mt-auto pt-2", grid ? "sm:pt-5" : "sm:hidden")}>
          <CardPrice product={product} />
        </div>
        <AvailabilityBadge
          status={product.availability}
          lowStock={product.lowStock}
          className={cn("order-5 mt-1.5 self-start", grid && "sm:hidden")}
        />
      </div>

      <div className={cn("col-span-2 space-y-2", grid ? "sm:p-4" : "sm:col-span-1")}>
        {!grid && (
          <div className="hidden text-right sm:block">
            <CardPrice product={product} />
          </div>
        )}
        <AddToCartWithQty
          unit={product.unit}
          product={{
            productId: product.id,
            slug: product.slug,
            sku: product.sku,
            title: product.title,
            unit: product.unit,
            priceTenge: product.companyPriceTenge ?? product.price,
            image: product.imageIsExample ? null : (product.image ?? null),
          }}
        />
        <InCartNote productId={product.id} unit={product.unit} />
        {/* On phones the photo and the title already open the product. */}
        {grid && (
          <div className="hidden gap-2 sm:flex">
            <Button asChild variant="outline" size="sm" className="h-11 flex-1 lg:h-9">
              <Link href={href}>Подробнее</Link>
            </Button>
            <QuickViewDialog product={product} />
          </div>
        )}
      </div>
    </article>
  );
}

function CardPrice({ product }: { product: CatalogProduct }) {
  return (
    <>
      <ProductPrice
        price={product.price}
        title={product.title}
        unit={product.unit}
        className="text-lg"
      />
      {product.companyPriceTenge != null && (
        <p className="mt-0.5 text-xs font-medium text-emerald-700">
          Ваша цена: {formatTenge(product.companyPriceTenge)}
        </p>
      )}
    </>
  );
}
