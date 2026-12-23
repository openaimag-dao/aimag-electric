"use client";

import { X } from "lucide-react";

import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { emptyFilters, type CatalogFacets } from "@/lib/catalog";
import { cn } from "@/lib/utils";

interface Chip {
  key: string;
  label: string;
  onRemove: () => void;
  phoneHidden?: boolean;
}

/** Removable chips summarizing every active filter — DigiKey-style. */
export function ActiveFilterChips({ facets }: { facets: CatalogFacets }) {
  const { filters, update, toggle, toggleNum, toggleAttr, commit } = useCatalogFilters();

  const labelFor = <T extends string | number>(options: { value: T; label: string }[], value: T) =>
    options.find((o) => o.value === value)?.label ?? String(value);

  const chips: Chip[] = [];

  if (filters.q) {
    chips.push({
      key: `q`,
      label: `Поиск: «${filters.q}»`,
      onRemove: () => update((prev) => ({ ...prev, q: "" })),
    });
  }
  filters.categories.forEach((v) =>
    chips.push({
      key: `cat-${v}`,
      label: labelFor(facets.categories, v),
      onRemove: () => toggle("categories", v),
      // Phones: the category is already the page title and "Все разделы" leads back.
      phoneHidden: true,
    })
  );
  filters.manufacturers.forEach((v) =>
    chips.push({
      key: `brand-${v}`,
      label: v,
      onRemove: () => toggle("manufacturers", v),
    })
  );
  filters.materials.forEach((v) =>
    chips.push({
      key: `mat-${v}`,
      label: v,
      onRemove: () => toggle("materials", v),
    })
  );
  filters.cores.forEach((v) =>
    chips.push({
      key: `cores-${v}`,
      label: `${v} жил.`,
      onRemove: () => toggleNum("cores", v),
    })
  );
  filters.crossSections.forEach((v) =>
    chips.push({
      key: `cs-${v}`,
      label: `${v} мм²`,
      onRemove: () => toggleNum("crossSections", v),
    })
  );
  filters.voltages.forEach((v) =>
    chips.push({
      key: `v-${v}`,
      label: `${v} кВ`,
      onRemove: () => toggleNum("voltages", v),
    })
  );
  for (const facet of facets.dynamicAttributes) {
    for (const v of filters.attrs[facet.key] ?? []) {
      chips.push({
        key: `attr-${facet.key}-${v}`,
        label: facet.unit ? `${v} ${facet.unit}` : v,
        onRemove: () => toggleAttr(facet.key, v),
      });
    }
  }
  if (filters.inStockOnly) {
    chips.push({
      key: "stock",
      label: "Только в наличии",
      onRemove: () => update((prev) => ({ ...prev, inStockOnly: false })),
    });
  }
  if (filters.priceMin !== null || filters.priceMax !== null) {
    const from = filters.priceMin !== null ? `от ${filters.priceMin}` : "";
    const to = filters.priceMax !== null ? `до ${filters.priceMax}` : "";
    chips.push({
      key: "price",
      label: `Цена ${from} ${to} ₸`.replace(/\s+/g, " ").trim(),
      onRemove: () => update((prev) => ({ ...prev, priceMin: null, priceMax: null })),
    });
  }

  if (chips.length === 0) return null;
  const phoneVisible = chips.filter((chip) => !chip.phoneHidden).length;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 max-sm:-mx-6 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-6",
        phoneVisible === 0 && "max-sm:hidden"
      )}
    >
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-steel-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 lg:min-h-0",
            chip.phoneHidden && "max-sm:hidden"
          )}
        >
          {chip.label}
          <X className="size-3" />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={() => commit({ ...emptyFilters, sort: filters.sort })}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-signal-700 underline-offset-2 hover:underline lg:min-h-0"
        >
          Сбросить всё
        </button>
      )}
    </div>
  );
}
