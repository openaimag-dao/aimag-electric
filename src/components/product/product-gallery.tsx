"use client";

import * as React from "react";
import { ZoomIn } from "lucide-react";

import { cn } from "@/lib/utils";
import { ProductThumbnail } from "@/components/catalog/product-thumbnail";
import { Badge } from "@/components/ui/badge";

/**
 * Product gallery. Renders the product's real photos when available; falls
 * back to a category-coded plate otherwise. Large main view + selectable
 * thumbnail strip.
 */
export function ProductGallery({
  categorySlug,
  images,
  exampleImage,
  badge,
  title,
}: {
  categorySlug: string;
  images?: string[];
  /** No own photo: a same-type product's photo, shown labelled as an example. */
  exampleImage?: string | null;
  badge?: string;
  title: string;
}) {
  const [active, setActive] = React.useState(0);
  const own = images ?? [];
  const isExample = own.length === 0 && Boolean(exampleImage);
  const photos = isExample ? [exampleImage as string] : own;

  return (
    <div className="flex flex-col gap-3">
      {/* Shorter on phones so title, price and CTA stay near the top of the page. */}
      <div className="relative aspect-[16/9] max-h-52 overflow-hidden rounded-2xl border border-border sm:aspect-[4/3] sm:max-h-none">
        <ProductThumbnail
          categorySlug={categorySlug}
          imageUrl={photos[active]}
          alt={title}
          className="h-full w-full"
          size="grid"
          priority
          isExample={isExample}
        />
        {badge && (
          <Badge variant="signal" className="absolute left-4 top-4 shadow-sm">
            {badge}
          </Badge>
        )}
        <span className="absolute bottom-4 right-4 hidden items-center gap-1.5 rounded-full bg-steel-950/70 px-3 py-1 text-xs font-medium text-white backdrop-blur sm:inline-flex">
          <ZoomIn className="size-3.5" />
          {title}
        </span>
      </div>

      {photos.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {isExample
            ? "Своего фото у этой позиции пока нет — показан похожий товар того же типа. Модель и комплектацию уточняйте у менеджера."
            : "Изображение может отличаться от товара. Модель и комплектацию уточняйте у менеджера."}
        </p>
      )}

      {photos.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5">
          {photos.map((photo, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Вид ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "aspect-square overflow-hidden rounded-lg border-2 transition-colors",
                i === active ? "border-signal" : "border-border hover:border-steel-300"
              )}
            >
              <ProductThumbnail
                categorySlug={categorySlug}
                imageUrl={photo}
                alt={title}
                className="h-full w-full"
                size="sm"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
