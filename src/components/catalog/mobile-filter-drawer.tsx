"use client";

import { SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { FilterSidebar } from "@/components/catalog/filter-sidebar";
import type { CatalogFacets } from "@/lib/catalog";

export function MobileFilterDrawer({
  facets,
  activeCount,
  total,
}: {
  facets: CatalogFacets;
  activeCount: number;
  total: number;
}) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="h-11 shrink-0 lg:hidden">
          <SlidersHorizontal className="size-4" />
          Фильтры
          {activeCount > 0 && (
            <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-signal text-[11px] font-bold text-steel-950">
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-[88%] max-w-sm flex-col p-0">
        <div className="flex-1 overflow-y-auto p-4 pt-12">
          <FilterSidebar facets={facets} />
        </div>
        {/* Filters apply instantly; this just closes the drawer onto the results. */}
        <div className="border-t border-border bg-card p-3">
          <SheetClose asChild>
            <Button className="w-full">
              {total > 0
                ? `Показать ${total} ${pluralGoods(total)}`
                : "Нет позиций — изменить фильтры"}
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function pluralGoods(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "товар";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "товара";
  return "товаров";
}
