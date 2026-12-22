"use client";

import * as React from "react";
import Link from "next/link";

import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { filtersToParams } from "@/lib/catalog-url";
import { emptyFilters } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { BrandDTO } from "@/server/dto";

/** Brands visible before "Показать все": phones / everything wider. */
const PHONE_COUNT = 10;
const WIDE_COUNT = 16;

/**
 * Manufacturer wall. Wordmarks are typeset (not raster logos) to stay crisp
 * and avoid low-quality images while signalling breadth of sourcing. Each one
 * opens the catalog filtered by that brand.
 */
export function Manufacturers({ brands }: { brands: BrandDTO[] }) {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <section className="border-b border-border bg-background py-12 sm:py-20 md:py-24">
      <div className="container">
        <SectionHeading
          eyebrow="Производители"
          title="Производители в каталоге"
          description="Нажмите на марку, чтобы увидеть её товары."
          align="center"
        />

        <div className="mx-auto mt-6 grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:mt-12 sm:grid-cols-4">
          {brands.map((m, i) => (
            <Link
              key={m.name}
              href={`/catalog?${filtersToParams({ ...emptyFilters, manufacturers: [m.name] })}`}
              prefetch={false}
              className={cn(
                "group flex-col items-center justify-center gap-1 bg-card px-3 py-4 text-center transition-colors hover:bg-secondary/60 sm:px-4 sm:py-7",
                expanded || i < PHONE_COUNT ? "flex" : i < WIDE_COUNT ? "hidden sm:flex" : "hidden"
              )}
            >
              <span className="font-display text-base font-bold tracking-tight text-steel-600 transition-colors group-hover:text-primary sm:text-lg">
                {m.name}
              </span>
              {m.origin && (
                <span className="font-mono text-[10px] uppercase tracking-wider text-steel-500">
                  {m.origin}
                </span>
              )}
            </Link>
          ))}
        </div>

        {!expanded && brands.length > PHONE_COUNT && (
          <div className={cn("mt-5 text-center", brands.length <= WIDE_COUNT && "sm:hidden")}>
            <Button type="button" variant="outline" onClick={() => setExpanded(true)}>
              Показать всех производителей ({brands.length})
            </Button>
          </div>
        )}

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Не нашли нужную марку? Укажите её в запросе КП.
        </p>
      </div>
    </section>
  );
}
