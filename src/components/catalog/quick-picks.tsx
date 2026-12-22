"use client";

import { ChevronLeft } from "lucide-react";

import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { OTHER_TYPE } from "@/lib/catalog-taxonomy";
import type { CatalogFacets } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const TYPE_KEY = "catalogType";
const MAX_PICKS = 14;
/** Large but secondary sections: shown after the electrical ones. */
const SECONDARY = new Set(["instrument", "krepezh", "szi-gsm", "prochee"]);

/**
 * Phone-only swipeable row above the products: categories first, then the
 * types of the chosen category — the two filters people start with, without
 * opening the drawer. Desktop has the sidebar for this.
 */
export function QuickPicks({ facets }: { facets: CatalogFacets }) {
  const { filters, selectCategory, toggleAttr, isPending } = useCatalogFilters();
  const category = filters.categories.length === 1 ? filters.categories[0] : null;
  const selectedTypes = filters.attrs[TYPE_KEY] ?? [];

  const source = category
    ? (facets.dynamicAttributes.find((f) => f.key === TYPE_KEY)?.options ?? [])
    : facets.categories;
  const isSelected = (value: string) => category !== null && selectedTypes.includes(value);
  const ranked = source
    .filter((o) => o.label !== OTHER_TYPE && (o.count > 0 || isSelected(o.value)))
    .sort(
      (a, b) => Number(SECONDARY.has(a.value)) - Number(SECONDARY.has(b.value)) || b.count - a.count
    );
  const picks = ranked.filter((o, i) => i < MAX_PICKS || isSelected(o.value));

  if (picks.length < 2 && !category) return null;

  return (
    <nav
      aria-label={category ? "Типы товаров" : "Разделы каталога"}
      aria-busy={isPending}
      className={cn(
        "-mx-6 mb-3 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:hidden [&::-webkit-scrollbar]:hidden",
        isPending && "opacity-60"
      )}
    >
      {category && (
        <button
          type="button"
          onClick={() => selectCategory(null)}
          className={cn(chip, "border-border bg-card pl-2 text-signal-700")}
        >
          <ChevronLeft className="size-4" />
          Все разделы
        </button>
      )}
      {picks.map((o) => {
        const active = isSelected(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={category ? active : undefined}
            onClick={() => (category ? toggleAttr(TYPE_KEY, o.value) : selectCategory(o.value))}
            className={cn(
              chip,
              active
                ? "border-signal bg-signal text-steel-950"
                : "border-border bg-card text-primary"
            )}
          >
            {o.label}
            <span className={cn("text-xs", active ? "text-steel-800" : "text-muted-foreground")}>
              {o.count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

const chip =
  "inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors";
