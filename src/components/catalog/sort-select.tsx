"use client";

import { ArrowUpDown } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { sortOptions } from "@/config/catalog-sort";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import type { SortKey } from "@/types/catalog";

export function SortSelect() {
  const { filters, update } = useCatalogFilters();

  return (
    <Select
      value={filters.sort}
      onValueChange={(value) =>
        update((prev) => ({ ...prev, sort: value as SortKey }), { keepPage: true })
      }
    >
      <SelectTrigger
        aria-label="Сортировка"
        className="h-11 min-w-0 flex-1 text-muted-foreground sm:h-10 sm:w-[230px] sm:flex-none [&>span]:min-w-0 [&>span]:flex-1 [&>span]:text-left"
      >
        <ArrowUpDown className="hidden size-4 shrink-0 sm:block" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {sortOptions.map((option) => (
          <SelectItem key={option.key} value={option.key}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
